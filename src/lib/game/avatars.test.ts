import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import {
  AVATARS,
  getAvatarById,
  getDefaultAvatarForPlayer,
  getRandomAvatarId,
  isValidAvatarId,
  resolveAvatar,
} from "./avatars.ts";

const publicDir = fileURLToPath(new URL("../../../public", import.meta.url));

describe("avatar catalog", () => {
  it("has 20 avatars with unique ids", () => {
    assert.equal(AVATARS.length, 20);
    assert.equal(new Set(AVATARS.map((a) => a.id)).size, 20);
  });

  it("has a webp file in public/avatars for every avatar, and nothing else", () => {
    for (const avatar of AVATARS) {
      assert.equal(avatar.src, `/avatars/${avatar.id}.webp`);
      assert.ok(existsSync(join(publicDir, avatar.src)), `missing ${avatar.src}`);
      assert.match(avatar.bg, /^#[0-9A-F]{6}$/i);
      assert.ok(avatar.name.length > 0 && avatar.alt.length > 0);
    }
    const files = readdirSync(join(publicDir, "avatars")).sort();
    assert.deepEqual(files, AVATARS.map((a) => `${a.id}.webp`).sort());
  });

  it("validates ids against the catalog", () => {
    assert.equal(isValidAvatarId("capibara-zen"), true);
    assert.equal(isValidAvatarId("no-existe"), false);
    assert.equal(isValidAvatarId(""), false);
    assert.equal(isValidAvatarId(null), false);
    assert.equal(isValidAvatarId(3), false);
    assert.equal(getAvatarById("cuy-campeon")?.name, "Cuy campeón");
    assert.equal(getAvatarById("no-existe"), null);
  });

  it("gives legacy players a deterministic fallback", () => {
    const a = getDefaultAvatarForPlayer("p_abcdefghijkl");
    assert.equal(getDefaultAvatarForPlayer("p_abcdefghijkl").id, a.id);
    assert.ok(isValidAvatarId(a.id));
    assert.equal(resolveAvatar(null, "p_abcdefghijkl").id, a.id);
    assert.equal(resolveAvatar("no-existe", "p_abcdefghijkl").id, a.id);
    assert.equal(resolveAvatar("rana-cantante", "p_abcdefghijkl").id, "rana-cantante");
    const spread = new Set(
      Array.from(
        { length: 60 },
        (_, i) => getDefaultAvatarForPlayer(`p_player${i}xxxxxx`.slice(0, 14)).id,
      ),
    );
    assert.ok(spread.size > 5, "fallback should spread across the catalog");
  });

  it("picks a random catalog id", () => {
    for (let i = 0; i < 50; i += 1) assert.ok(isValidAvatarId(getRandomAvatarId()));
  });
});
