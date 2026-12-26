import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { createServer, type ViteDevServer } from "vite";
import type { Result, Snapshot } from "./types.ts";

// Loads the real server engine through Vite so "@/lib/db" and the migration
// glob resolve exactly as in the app. Without DATABASE_URL it uses the
// in-memory PGLite fallback, never a real database.
type Engine = typeof import("./engine.server.ts");
type Db = {
  getSql: () => Promise<{ query: <T>(text: string, params?: unknown[]) => Promise<T[]> }>;
};

const HOST = "p_hosthosthost";
const GUEST = "p_guestguestgu";
const LATE = "p_latelatelate";

let server: ViteDevServer;
let engine: Engine;
let sql: Awaited<ReturnType<Db["getSql"]>>;

before(async () => {
  const root = fileURLToPath(new URL("../../..", import.meta.url));
  server = await createServer({
    root,
    server: { middlewareMode: true },
    appType: "custom",
    logLevel: "error",
  });
  engine = (await server.ssrLoadModule("/src/lib/game/engine.server.ts")) as Engine;
  const db = (await server.ssrLoadModule("/src/lib/db.ts")) as Db;
  sql = await db.getSql();
});

after(async () => {
  await server?.close();
});

function snap(result: Result): Snapshot {
  assert.equal(result.ok, true, result.ok ? "" : result.error);
  return (result as { ok: true; snapshot: Snapshot }).snapshot;
}

async function newRoom(): Promise<string> {
  const created = await engine.createRoom({ playerId: HOST, name: "Ana" });
  assert.equal(created.ok, true);
  return (created as { ok: true; code: string }).code;
}

/** Simulates a disconnect: the player stops polling, so last_seen goes stale (> 12 s). */
async function goOffline(code: string, playerId: string): Promise<void> {
  await sql.query(
    "update players set last_seen = now() - interval '60 seconds' where room_code = $1 and id = $2",
    [code, playerId],
  );
}

async function storedHost(code: string): Promise<string> {
  const rows = await sql.query<{ host_id: string }>("select host_id from rooms where code = $1", [
    code,
  ]);
  return rows[0]!.host_id;
}

describe("room organizer stays the creator", () => {
  it("sets the creator as organizer when the room is created", async () => {
    const code = await newRoom();
    const view = snap(await engine.syncRoom({ code, playerId: HOST }));
    assert.equal(view.hostId, HOST);
    assert.equal(view.players.find((p) => p.id === HOST)?.isHost, true);
    assert.equal(await storedHost(code), HOST);
  });

  it("keeps the organizer when they disconnect and another player keeps polling", async () => {
    const code = await newRoom();
    snap(await engine.syncRoom({ code, playerId: GUEST, name: "Beto" }));
    await goOffline(code, HOST);

    for (let i = 0; i < 3; i += 1) {
      const view = snap(await engine.syncRoom({ code, playerId: GUEST }));
      assert.equal(view.hostId, HOST);
      const host = view.players.find((p) => p.id === HOST);
      assert.equal(host?.isHost, true);
      assert.equal(host?.connected, false);
      assert.equal(view.players.find((p) => p.id === GUEST)?.isHost, false);
    }
    assert.equal(await storedHost(code), HOST);
  });

  it("does not make a player who joins while the organizer is offline the organizer", async () => {
    const code = await newRoom();
    await goOffline(code, HOST);
    const joined = snap(await engine.syncRoom({ code, playerId: LATE, name: "Caro" }));
    assert.equal(joined.hostId, HOST);
    assert.equal(joined.players.find((p) => p.id === LATE)?.isHost, false);
    assert.equal(await storedHost(code), HOST);
  });

  it("does not give organizer actions to another player while the organizer is offline", async () => {
    const code = await newRoom();
    snap(await engine.syncRoom({ code, playerId: GUEST, name: "Beto" }));
    await goOffline(code, HOST);
    snap(await engine.syncRoom({ code, playerId: GUEST }));

    const started = await engine.startGame({ code, playerId: GUEST });
    assert.equal(started.ok, false);
    const view = snap(await engine.syncRoom({ code, playerId: GUEST }));
    assert.equal(view.phase, "lobby");
    assert.equal(view.hostId, HOST);
  });

  it("recognizes the organizer again after they reconnect or reload with the same id", async () => {
    const code = await newRoom();
    snap(await engine.syncRoom({ code, playerId: GUEST, name: "Beto" }));
    await goOffline(code, HOST);
    snap(await engine.syncRoom({ code, playerId: GUEST }));

    // Reload / rejoin: the browser sends the player id kept in localStorage.
    const back = snap(await engine.syncRoom({ code, playerId: HOST, name: "Ana" }));
    assert.equal(back.hostId, HOST);
    assert.equal(back.youId, HOST);
    assert.equal(back.players.find((p) => p.id === HOST)?.isHost, true);
    assert.equal(back.players.find((p) => p.id === HOST)?.connected, true);
    assert.equal(back.players.length, 2, "rejoining must not create a duplicate player");

    const started = snap(await engine.startGame({ code, playerId: HOST }));
    assert.equal(started.phase, "playing");
    assert.equal(started.hostId, HOST);
  });

  it("keeps the organizer through a disconnect in the middle of a game", async () => {
    const code = await newRoom();
    snap(await engine.syncRoom({ code, playerId: GUEST, name: "Beto" }));
    snap(await engine.startGame({ code, playerId: HOST }));
    await goOffline(code, HOST);

    const during = snap(await engine.syncRoom({ code, playerId: GUEST }));
    assert.equal(during.hostId, HOST);
    snap(await engine.stopRound({ code, playerId: GUEST }));

    const review = snap(await engine.syncRoom({ code, playerId: GUEST }));
    assert.equal(review.phase, "validating");
    assert.equal(review.hostId, HOST);
    const guestClose = await engine.closeRound({ code, playerId: GUEST });
    assert.equal(guestClose.ok, false);

    const back = snap(await engine.syncRoom({ code, playerId: HOST }));
    assert.equal(back.hostId, HOST);
    const closed = snap(await engine.closeRound({ code, playerId: HOST }));
    assert.notEqual(closed.phase, "validating");
    assert.equal(closed.hostId, HOST);
  });
});
