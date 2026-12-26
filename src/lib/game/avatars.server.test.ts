import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { createServer, type ViteDevServer } from "vite";
import { getDefaultAvatarForPlayer, isValidAvatarId } from "./avatars.ts";
import { createSchema, syncSchema } from "./schema.ts";
import type { Result, Snapshot } from "./types.ts";

// Real engine through Vite, on the in-memory PGLite fallback (no DATABASE_URL),
// so migrations run exactly as in the app and no real database is touched.
type Engine = typeof import("./engine.server.ts");
type Db = {
  getSql: () => Promise<{ query: <T>(text: string, params?: unknown[]) => Promise<T[]> }>;
};

const HOST = "p_hosthosthost";
const GUEST = "p_guestguestgu";
const LEGACY = "p_legacylegacy";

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

async function newRoom(avatar?: string): Promise<string> {
  const created = await engine.createRoom({ playerId: HOST, name: "Ana", avatar });
  assert.equal(created.ok, true);
  return (created as { ok: true; code: string }).code;
}

async function storedAvatar(code: string, playerId: string): Promise<string | null> {
  const rows = await sql.query<{ avatar: string | null }>(
    "select avatar from players where room_code = $1 and id = $2",
    [code, playerId],
  );
  return rows[0]?.avatar ?? null;
}

function avatarOf(view: Snapshot, playerId: string): string | undefined {
  return view.players.find((p) => p.id === playerId)?.avatar;
}

describe("player avatars on the server", () => {
  it("applies the avatar migration on PGLite and keeps the column nullable", async () => {
    const applied = await sql.query<{ name: string }>("select name from _migrations order by name");
    assert.ok(applied.some((row) => row.name === "0004_player_avatars.sql"));
    const cols = await sql.query<{ column_name: string; is_nullable: string }>(
      "select column_name, is_nullable from information_schema.columns where table_name = 'players' and column_name = 'avatar'",
    );
    assert.equal(cols.length, 1);
    assert.equal(cols[0]!.is_nullable, "YES");
  });

  it("stores the avatar chosen when creating a room", async () => {
    const code = await newRoom("pulpo-ocupado");
    assert.equal(await storedAvatar(code, HOST), "pulpo-ocupado");
    const view = snap(await engine.syncRoom({ code, playerId: HOST }));
    assert.equal(avatarOf(view, HOST), "pulpo-ocupado");
  });

  it("stores the avatar chosen when joining a room", async () => {
    const code = await newRoom("pulpo-ocupado");
    const view = snap(
      await engine.syncRoom({ code, playerId: GUEST, name: "Beto", avatar: "rana-cantante" }),
    );
    assert.equal(await storedAvatar(code, GUEST), "rana-cantante");
    assert.equal(avatarOf(view, GUEST), "rana-cantante");
    assert.equal(avatarOf(view, HOST), "pulpo-ocupado");
  });

  it("keeps the avatar on reconnect or reload, even if the browser sends another one", async () => {
    const code = await newRoom("pulpo-ocupado");
    snap(await engine.syncRoom({ code, playerId: GUEST, name: "Beto", avatar: "rana-cantante" }));
    const back = snap(
      await engine.syncRoom({ code, playerId: GUEST, name: "Beto", avatar: "chile-bravo" }),
    );
    assert.equal(avatarOf(back, GUEST), "rana-cantante");
    const again = snap(await engine.syncRoom({ code, playerId: GUEST }));
    assert.equal(avatarOf(again, GUEST), "rana-cantante");
    const host = snap(
      await engine.syncRoom({ code, playerId: HOST, name: "Ana", avatar: "nube-llorona" }),
    );
    assert.equal(avatarOf(host, HOST), "pulpo-ocupado");
    assert.equal(host.players.length, 2);
  });

  it("falls back gracefully when the avatar is missing or invalid", async () => {
    const code = await newRoom("no-existe");
    assert.equal(await storedAvatar(code, HOST), null);
    let view = snap(await engine.syncRoom({ code, playerId: HOST }));
    assert.equal(avatarOf(view, HOST), getDefaultAvatarForPlayer(HOST).id);

    view = snap(await engine.syncRoom({ code, playerId: GUEST, name: "Beto" }));
    assert.equal(await storedAvatar(code, GUEST), null);
    const guestAvatar = avatarOf(view, GUEST)!;
    assert.ok(isValidAvatarId(guestAvatar));
    assert.equal(guestAvatar, getDefaultAvatarForPlayer(GUEST).id);

    // A later valid choice fills in a player who has none yet.
    view = snap(
      await engine.syncRoom({ code, playerId: GUEST, name: "Beto", avatar: "huevo-cool" }),
    );
    assert.equal(avatarOf(view, GUEST), "huevo-cool");
  });

  it("shows a deterministic avatar for players saved before avatars existed", async () => {
    const code = await newRoom("pina-fiesta");
    await sql.query(
      "insert into players (room_code, id, name, color_idx) values ($1, $2, 'Viejo', 3)",
      [code, LEGACY],
    );
    const view = snap(await engine.syncRoom({ code, playerId: HOST }));
    assert.equal(avatarOf(view, LEGACY), getDefaultAvatarForPlayer(LEGACY).id);
  });

  it("accepts avatar in the request schemas without rejecting bad values", () => {
    assert.equal(
      createSchema.safeParse({ playerId: HOST, name: "Ana", avatar: "cuy-campeon" }).success,
      true,
    );
    assert.equal(createSchema.safeParse({ playerId: HOST, name: "Ana" }).success, true);
    const bad = createSchema.safeParse({ playerId: HOST, name: "Ana", avatar: 42 });
    assert.equal(bad.success, true);
    assert.equal(bad.success && bad.data.avatar, undefined);
    const long = syncSchema.safeParse({ code: "ABCD", playerId: GUEST, avatar: "x".repeat(100) });
    assert.equal(long.success, true);
    assert.equal(long.success && long.data.avatar, undefined);
  });
});
