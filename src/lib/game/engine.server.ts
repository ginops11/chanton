import { getSql, type Sql } from "@/lib/db";
import {
  awardsFromJudge,
  cleanAnswer,
  cleanCategory,
  cleanName,
  DEFAULT_CATEGORIES,
  fold,
  judge,
  pickLetter,
  cleanExcluded,
  HARD_LETTERS,
} from "./rules";
import { isValidAvatarId, resolveAvatar } from "./avatars";
import type { AwardView, EndMode, OverrideView, Phase, Result, Settings, Snapshot, Vote, VoteView } from "./types";
import { NEED_NAME } from "./types";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const STALE_SECS = 12;
const MAX_PLAYERS = 30;

interface RoomRow {
  code: string;
  host_id: string;
  phase: string;
  round_num: number;
  total_rounds: number;
  seconds: number;
  end_mode: string;
  categories: unknown;
  unique_points: number;
  shared_points: number;
  excluded_letters: unknown;
  letter: string | null;
  used_letters: unknown;
  stopped_by: string | null;
  revision: number;
  ends_ms: number | null;
  now_ms: number;
}

function asStrings(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value) as unknown;
      if (Array.isArray(parsed)) return parsed.map(String);
    } catch {
      return [];
    }
  }
  return [];
}

function num(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "bigint") return Number(value);
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function numOrNull(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  return num(value);
}

function phaseOf(value: string): Phase {
  if (
    value === "lobby" ||
    value === "playing" ||
    value === "validating" ||
    value === "results" ||
    value === "final"
  ) {
    return value;
  }
  return "lobby";
}

function endModeOf(value: string): EndMode {
  if (value === "stop" || value === "timer" || value === "either") return value;
  return "either";
}

async function freshCode(sql: Sql): Promise<string | null> {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const bytes = crypto.getRandomValues(new Uint8Array(4));
    const code = Array.from(bytes, (byte) => ALPHABET[byte % ALPHABET.length]).join("");
    const existing = await sql.query<{ code: string }>("select code from rooms where code = $1", [code]);
    if (existing.length === 0) return code;
  }
  return null;
}

async function readRoom(sql: Sql, code: string): Promise<RoomRow | null> {
  const rows = await sql.query<RoomRow>(
    `select code, host_id, phase, round_num, total_rounds, seconds, end_mode,
            categories, unique_points, shared_points, excluded_letters, letter, used_letters,
            stopped_by, revision,
            (extract(epoch from ends_at) * 1000)::bigint as ends_ms,
            (extract(epoch from now()) * 1000)::bigint as now_ms
     from rooms where code = $1`,
    [code],
  );
  return rows[0] ?? null;
}

async function expireTimer(sql: Sql, code: string): Promise<void> {
  await sql.query(
    `update rooms
        set phase = 'validating',
            stopped_by = null,
            revision = revision + 1
      where code = $1
        and phase = 'playing'
        and ends_at is not null
        and ends_at <= now()`,
    [code],
  );
}

async function loadSnapshot(sql: Sql, code: string, youId: string): Promise<Snapshot | null> {
  const room = await readRoom(sql, code);
  if (!room) return null;
  const phase = phaseOf(room.phase);
  const round = num(room.round_num);
  const categories = asStrings(room.categories);
  const serverNow = num(room.now_ms);
  const players = await sql.query<{
    id: string;
    name: string;
    color_idx: number;
    avatar: string | null;
    score: number;
    draft_seq: number;
    seen_ms: number;
  }>(
    `select id, name, color_idx, avatar, score, draft_seq,
            (extract(epoch from last_seen) * 1000)::bigint as seen_ms
       from players
      where room_code = $1
      order by joined_at asc`,
    [code],
  );
  const answerRows = await sql.query<{ player_id: string; category: string; text: string }>(
    `select player_id, category, text from answers where room_code = $1 and round_num = $2`,
    [code, round],
  );
  const voteRows = await sql.query<{
    category: string;
    target_id: string;
    voter_id: string;
    vote: string;
  }>(
    `select category, target_id, voter_id, vote
       from votes where room_code = $1 and round_num = $2`,
    [code, round],
  );
  const overrideRows = await sql.query<{ category: string; target_id: string; status: string }>(
    `select category, target_id, status from overrides where room_code = $1 and round_num = $2`,
    [code, round],
  );
  const pointRows = await sql.query<{ player_id: string; category: string; points: number }>(
    `select player_id, category, points from round_points where room_code = $1 and round_num = $2`,
    [code, round],
  );

  const allAnswers: Record<string, Record<string, string>> = {};
  const filled = new Map<string, number>();
  for (const row of answerRows) {
    const bucket = allAnswers[row.player_id] ?? {};
    bucket[row.category] = row.text;
    allAnswers[row.player_id] = bucket;
    if (row.text.trim()) filled.set(row.player_id, (filled.get(row.player_id) ?? 0) + 1);
  }

  const reveal = phase === "validating" || phase === "results" || phase === "final";
  const answers: Record<string, Record<string, string>> = {};
  if (reveal) {
    Object.assign(answers, allAnswers);
  } else if (allAnswers[youId]) {
    answers[youId] = allAnswers[youId];
  }

  const you = players.find((player) => player.id === youId);
  const settings: Settings = {
    totalRounds: num(room.total_rounds, 3),
    seconds: num(room.seconds, 60),
    endMode: endModeOf(room.end_mode),
    categories,
    uniquePoints: num(room.unique_points, 100),
    sharedPoints: num(room.shared_points, 50),
    excludedLetters: cleanExcluded(asStrings(room.excluded_letters)),
  };

  const votes: VoteView[] = reveal
    ? voteRows
        .filter((row) => row.vote === "up" || row.vote === "down")
        .map((row) => ({
          category: row.category,
          targetId: row.target_id,
          voterId: row.voter_id,
          vote: row.vote as Vote,
        }))
    : [];
  const overrides: OverrideView[] = reveal
    ? overrideRows
        .filter((row) => row.status === "valid" || row.status === "invalid")
        .map((row) => ({
          category: row.category,
          targetId: row.target_id,
          status: row.status as "valid" | "invalid",
        }))
    : [];
  const awarded: AwardView[] = pointRows.map((row) => ({
    playerId: row.player_id,
    category: row.category,
    points: num(row.points),
  }));

  return {
    code: room.code,
    phase,
    hostId: room.host_id,
    youId,
    revision: num(room.revision),
    yourDraftSeq: num(you?.draft_seq),
    round,
    settings,
    letter: room.letter ? String(room.letter) : null,
    usedLetters: asStrings(room.used_letters),
    endsAt: numOrNull(room.ends_ms),
    serverNow,
    stoppedBy: room.stopped_by,
    players: players.map((player) => ({
      id: player.id,
      name: player.name,
      color: num(player.color_idx),
      avatar: resolveAvatar(player.avatar, player.id).id,
      score: num(player.score),
      connected: serverNow - num(player.seen_ms) < STALE_SECS * 1000,
      isHost: player.id === room.host_id,
      filled: filled.get(player.id) ?? 0,
    })),
    answers,
    votes,
    overrides,
    awarded,
  };
}

async function failOrSnap(sql: Sql, code: string, youId: string, error: string): Promise<Result> {
  const snapshot = await loadSnapshot(sql, code, youId);
  if (!snapshot) return { ok: false, error };
  return { ok: false, error };
}

async function okSnap(sql: Sql, code: string, youId: string): Promise<Result> {
  const snapshot = await loadSnapshot(sql, code, youId);
  if (!snapshot) return { ok: false, error: "Esa sala no existe o ya cerró." };
  return { ok: true, snapshot };
}

function normalizeSettings(input: Settings): { ok: true; settings: Settings } | { ok: false; error: string } {
  const seen = new Set<string>();
  const categories: string[] = [];
  for (const raw of input.categories) {
    const category = cleanCategory(raw);
    if (!category) continue;
    const key = fold(category);
    if (seen.has(key)) continue;
    seen.add(key);
    categories.push(category);
  }
  if (categories.length < 3) return { ok: false, error: "Elige al menos 3 categorías." };
  if (categories.length > 12) return { ok: false, error: "Máximo 12 categorías." };
  let uniquePoints = Math.min(200, Math.max(10, Math.round(input.uniquePoints)));
  let sharedPoints = Math.min(200, Math.max(0, Math.round(input.sharedPoints)));
  if (sharedPoints > uniquePoints) sharedPoints = uniquePoints;
  let seconds = input.seconds;
  const endMode = input.endMode;
  if (endMode !== "stop" && seconds === 0) seconds = 60;
  return {
    ok: true,
    settings: {
      totalRounds: Math.min(8, Math.max(1, input.totalRounds)),
      seconds,
      endMode,
      categories,
      uniquePoints,
      sharedPoints,
      excludedLetters: cleanExcluded(input.excludedLetters),
    },
  };
}

export async function createRoom(input: { playerId: string; name: string; avatar?: string }): Promise<
  { ok: true; code: string } | { ok: false; error: string }
> {
  const name = cleanName(input.name);
  if (!name) return { ok: false, error: "Escribe tu nombre para crear la sala." };
  const sql = await getSql();
  await sql.query(`delete from rooms where created_at < now() - interval '24 hours'`);
  const code = await freshCode(sql);
  if (!code) return { ok: false, error: "No pude crear la sala. Intenta otra vez." };
  const categories = JSON.stringify(DEFAULT_CATEGORIES);
  const excluded = JSON.stringify(HARD_LETTERS);
  await sql.query(
    `insert into rooms (
       code, host_id, phase, round_num, total_rounds, seconds, end_mode,
       categories, unique_points, shared_points, excluded_letters, used_letters, revision
     ) values (
       $1, $2, 'lobby', 0, 3, 60, 'either', $3::jsonb, 100, 50, $4::jsonb, '[]'::jsonb, 1
     )`,
    [code, input.playerId, categories, excluded],
  );
  await sql.query(
    `insert into players (room_code, id, name, color_idx, avatar, score, draft_seq)
     values ($1, $2, $3, 0, $4, 0, 0)`,
    [code, input.playerId, name, chosenAvatar(input.avatar)],
  );
  return { ok: true, code };
}

/** The avatar to store for a new player: the chosen one if valid, else null (fallback on read). */
function chosenAvatar(value: unknown): string | null {
  return isValidAvatarId(value) ? value : null;
}

export async function syncRoom(input: {
  code: string;
  playerId: string;
  name?: string;
  avatar?: string;
}): Promise<Result> {
  const sql = await getSql();
  const room = await readRoom(sql, input.code);
  if (!room) return { ok: false, error: "Esa sala no existe o ya cerró." };
  const name = input.name ? cleanName(input.name) : "";
  const existing = await sql.query<{ id: string }>(
    `select id from players where room_code = $1 and id = $2`,
    [input.code, input.playerId],
  );
  if (existing.length === 0) {
    if (!name) return { ok: false, error: NEED_NAME };
    const countRows = await sql.query<{ n: number }>(
      `select count(*)::int as n from players where room_code = $1`,
      [input.code],
    );
    const count = num(countRows[0]?.n);
    if (count >= MAX_PLAYERS) return { ok: false, error: `La sala está llena (máximo ${MAX_PLAYERS}).` };
    await sql.query(
      `insert into players (room_code, id, name, color_idx, avatar, score, draft_seq)
       values ($1, $2, $3, $4, $5, 0, 0)`,
      [input.code, input.playerId, name, count % 8, chosenAvatar(input.avatar)],
    );
  } else {
    // Reconnect / reload: keep the avatar chosen when the player joined. Only a
    // player without one yet (joined before avatars existed) takes a valid choice.
    const avatar = chosenAvatar(input.avatar);
    if (name) {
      await sql.query(
        `update players
            set last_seen = now(), name = $3, avatar = coalesce(avatar, $4)
          where room_code = $1 and id = $2`,
        [input.code, input.playerId, name, avatar],
      );
    } else {
      await sql.query(
        `update players
            set last_seen = now(), avatar = coalesce(avatar, $3)
          where room_code = $1 and id = $2`,
        [input.code, input.playerId, avatar],
      );
    }
  }
  await expireTimer(sql, input.code);
  // The organizer (host_id) is whoever created the room and never changes,
  // even if they disconnect, reload or go stale. No host hand-off here.
  return okSnap(sql, input.code, input.playerId);
}

export async function saveSettings(input: {
  code: string;
  playerId: string;
  settings: Settings;
}): Promise<Result> {
  const sql = await getSql();
  const normalized = normalizeSettings(input.settings);
  if (!normalized.ok) return failOrSnap(sql, input.code, input.playerId, normalized.error);
  const settings = normalized.settings;
  const updated = await sql.query(
    `update rooms
        set total_rounds = $2,
            seconds = $3,
            end_mode = $4,
            categories = $5::jsonb,
            unique_points = $6,
            shared_points = $7,
            excluded_letters = $8::jsonb,
            revision = revision + 1
      where code = $1 and host_id = $9 and phase = 'lobby'`,
    [
      input.code,
      settings.totalRounds,
      settings.seconds,
      settings.endMode,
      JSON.stringify(settings.categories),
      settings.uniquePoints,
      settings.sharedPoints,
      JSON.stringify(settings.excludedLetters),
      input.playerId,
    ],
  );
  if (updated.length === 0 && !(await readRoom(sql, input.code))) {
    return { ok: false, error: "Esa sala no existe o ya cerró." };
  }
  const room = await readRoom(sql, input.code);
  if (room && (room.host_id !== input.playerId || phaseOf(room.phase) !== "lobby")) {
    return failOrSnap(sql, input.code, input.playerId, "Solo el anfitrión cambia las reglas, y solo antes de empezar.");
  }
  return okSnap(sql, input.code, input.playerId);
}

export async function saveAnswers(input: {
  code: string;
  playerId: string;
  seq: number;
  answers: Record<string, string>;
}): Promise<Result> {
  const sql = await getSql();
  const room = await readRoom(sql, input.code);
  if (!room) return { ok: false, error: "Esa sala no existe o ya cerró." };
  if (phaseOf(room.phase) !== "playing") return okSnap(sql, input.code, input.playerId);
  const claimed = await sql.query(
    `update players
        set draft_seq = $3, last_seen = now()
      where room_code = $1 and id = $2 and draft_seq < $3
      returning draft_seq`,
    [input.code, input.playerId, input.seq],
  );
  if (claimed.length === 0) return okSnap(sql, input.code, input.playerId);
  const categories = asStrings(room.categories);
  for (const category of categories) {
    const text = cleanAnswer(input.answers[category] ?? "");
    await sql.query(
      `insert into answers (room_code, round_num, player_id, category, text)
       values ($1, $2, $3, $4, $5)
       on conflict (room_code, round_num, player_id, category)
       do update set text = excluded.text`,
      [input.code, num(room.round_num), input.playerId, category, text],
    );
  }
  await sql.query(`update rooms set revision = revision + 1 where code = $1`, [input.code]);
  return okSnap(sql, input.code, input.playerId);
}

export async function stopRound(input: { code: string; playerId: string }): Promise<Result> {
  const sql = await getSql();
  const room = await readRoom(sql, input.code);
  if (!room) return { ok: false, error: "Esa sala no existe o ya cerró." };
  if (endModeOf(room.end_mode) === "timer") {
    return failOrSnap(sql, input.code, input.playerId, "Esta ronda solo la cierra el reloj.");
  }
  const member = await sql.query(
    `select id from players where room_code = $1 and id = $2`,
    [input.code, input.playerId],
  );
  if (member.length === 0) return { ok: false, error: "No estás en esta sala." };
  await sql.query(
    `update rooms
        set phase = 'validating',
            stopped_by = $2,
            revision = revision + 1
      where code = $1 and phase = 'playing'`,
    [input.code, input.playerId],
  );
  return okSnap(sql, input.code, input.playerId);
}

export async function castVote(input: {
  code: string;
  playerId: string;
  category: string;
  targetId: string;
  vote: Vote | null;
}): Promise<Result> {
  const sql = await getSql();
  const room = await readRoom(sql, input.code);
  if (!room) return { ok: false, error: "Esa sala no existe o ya cerró." };
  if (phaseOf(room.phase) !== "validating") return okSnap(sql, input.code, input.playerId);
  if (input.playerId === input.targetId) {
    return failOrSnap(sql, input.code, input.playerId, "No puedes votar tu propia respuesta.");
  }
  const round = num(room.round_num);
  if (input.vote === null) {
    await sql.query(
      `delete from votes
        where room_code = $1 and round_num = $2 and category = $3 and target_id = $4 and voter_id = $5`,
      [input.code, round, input.category, input.targetId, input.playerId],
    );
  } else {
    await sql.query(
      `insert into votes (room_code, round_num, category, target_id, voter_id, vote)
       values ($1, $2, $3, $4, $5, $6)
       on conflict (room_code, round_num, category, target_id, voter_id)
       do update set vote = excluded.vote`,
      [input.code, round, input.category, input.targetId, input.playerId, input.vote],
    );
  }
  await sql.query(`update rooms set revision = revision + 1 where code = $1`, [input.code]);
  return okSnap(sql, input.code, input.playerId);
}

export async function setOverride(input: {
  code: string;
  playerId: string;
  category: string;
  targetId: string;
  status: "valid" | "invalid" | null;
}): Promise<Result> {
  const sql = await getSql();
  const room = await readRoom(sql, input.code);
  if (!room) return { ok: false, error: "Esa sala no existe o ya cerró." };
  if (room.host_id !== input.playerId) {
    return failOrSnap(sql, input.code, input.playerId, "Solo el anfitrión decide los desacuerdos.");
  }
  if (phaseOf(room.phase) !== "validating") return okSnap(sql, input.code, input.playerId);
  const round = num(room.round_num);
  if (input.status === null) {
    await sql.query(
      `delete from overrides
        where room_code = $1 and round_num = $2 and category = $3 and target_id = $4`,
      [input.code, round, input.category, input.targetId],
    );
  } else {
    await sql.query(
      `insert into overrides (room_code, round_num, category, target_id, status)
       values ($1, $2, $3, $4, $5)
       on conflict (room_code, round_num, category, target_id)
       do update set status = excluded.status`,
      [input.code, round, input.category, input.targetId, input.status],
    );
  }
  await sql.query(`update rooms set revision = revision + 1 where code = $1`, [input.code]);
  return okSnap(sql, input.code, input.playerId);
}

async function writeScores(
  sql: Sql,
  code: string,
  round: number,
  awarded: AwardView[],
): Promise<void> {
  if (awarded.length === 0) return;
  const values: unknown[] = [];
  const chunks: string[] = [];
  for (const row of awarded) {
    const base = values.length;
    chunks.push(`($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5})`);
    values.push(code, round, row.playerId, row.category, row.points);
  }
  await sql.query(
    `with ins as (
       insert into round_points (room_code, round_num, player_id, category, points)
       values ${chunks.join(", ")}
       on conflict (room_code, round_num, player_id, category) do nothing
       returning player_id, points
     ),
     agg as (
       select player_id, sum(points)::int as pts from ins group by player_id
     )
     update players p
        set score = p.score + agg.pts
       from agg
      where p.room_code = $1
        and p.id = agg.player_id`,
    values,
  );
}

export async function closeRound(input: { code: string; playerId: string }): Promise<Result> {
  const sql = await getSql();
  const room = await readRoom(sql, input.code);
  if (!room) return { ok: false, error: "Esa sala no existe o ya cerró." };
  if (room.host_id !== input.playerId) {
    return failOrSnap(sql, input.code, input.playerId, "Solo el anfitrión cierra la validación.");
  }
  if (phaseOf(room.phase) !== "validating") return okSnap(sql, input.code, input.playerId);
  const round = num(room.round_num);
  const categories = asStrings(room.categories);
  const players = await sql.query<{ id: string }>(
    `select id from players where room_code = $1 order by joined_at asc`,
    [input.code],
  );
  const answerRows = await sql.query<{ player_id: string; category: string; text: string }>(
    `select player_id, category, text from answers where room_code = $1 and round_num = $2`,
    [input.code, round],
  );
  const voteRows = await sql.query<{ category: string; target_id: string; voter_id: string; vote: string }>(
    `select category, target_id, voter_id, vote from votes where room_code = $1 and round_num = $2`,
    [input.code, round],
  );
  const overrideRows = await sql.query<{ category: string; target_id: string; status: string }>(
    `select category, target_id, status from overrides where room_code = $1 and round_num = $2`,
    [input.code, round],
  );
  const answers: Record<string, Record<string, string>> = {};
  for (const row of answerRows) {
    const bucket = answers[row.player_id] ?? {};
    bucket[row.category] = row.text;
    answers[row.player_id] = bucket;
  }
  const board = judge({
    playerIds: players.map((player) => player.id),
    categories,
    letter: room.letter ?? "A",
    answers,
    votes: voteRows
      .filter((row) => row.vote === "up" || row.vote === "down")
      .map((row) => ({
        category: row.category,
        targetId: row.target_id,
        voterId: row.voter_id,
        vote: row.vote as Vote,
      })),
    overrides: overrideRows
      .filter((row) => row.status === "valid" || row.status === "invalid")
      .map((row) => ({
        category: row.category,
        targetId: row.target_id,
        status: row.status as "valid" | "invalid",
      })),
    uniquePoints: num(room.unique_points, 100),
    sharedPoints: num(room.shared_points, 50),
  });
  await writeScores(sql, input.code, round, awardsFromJudge(board));
  const nextPhase = round >= num(room.total_rounds) ? "final" : "results";
  await sql.query(
    `update rooms
        set phase = $2, revision = revision + 1
      where code = $1 and phase = 'validating' and host_id = $3`,
    [input.code, nextPhase, input.playerId],
  );
  return okSnap(sql, input.code, input.playerId);
}

async function openRound(
  sql: Sql,
  code: string,
  playerId: string,
  fromPhase: Phase,
  round: number,
): Promise<Result> {
  const room = await readRoom(sql, code);
  if (!room) return { ok: false, error: "Esa sala no existe o ya cerró." };
  if (room.host_id !== playerId) {
    return failOrSnap(sql, code, playerId, "Solo el anfitrión pasa de ronda.");
  }
  if (phaseOf(room.phase) !== fromPhase) return okSnap(sql, code, playerId);
  const settings = normalizeSettings({
    totalRounds: num(room.total_rounds, 3),
    seconds: num(room.seconds, 60),
    endMode: endModeOf(room.end_mode),
    categories: asStrings(room.categories),
    uniquePoints: num(room.unique_points, 100),
    sharedPoints: num(room.shared_points, 50),
    excludedLetters: cleanExcluded(asStrings(room.excluded_letters)),
  });
  if (!settings.ok) return failOrSnap(sql, code, playerId, settings.error);
  const drawn = pickLetter(asStrings(room.used_letters), settings.settings.excludedLetters);
  const timed = settings.settings.endMode !== "stop" && settings.settings.seconds > 0;
  await sql.query(
    `update rooms
        set phase = 'playing',
            round_num = $2,
            letter = $3,
            used_letters = $4::jsonb,
            ends_at = case when $5::boolean then now() + make_interval(secs => $6) else null end,
            stopped_by = null,
            revision = revision + 1
      where code = $1 and host_id = $7 and phase = $8`,
    [
      code,
      round,
      drawn.letter,
      JSON.stringify(drawn.used),
      timed,
      settings.settings.seconds,
      playerId,
      fromPhase,
    ],
  );
  return okSnap(sql, code, playerId);
}

export async function startGame(input: { code: string; playerId: string }): Promise<Result> {
  const sql = await getSql();
  return openRound(sql, input.code, input.playerId, "lobby", 1);
}

export async function nextRound(input: { code: string; playerId: string }): Promise<Result> {
  const sql = await getSql();
  const room = await readRoom(sql, input.code);
  if (!room) return { ok: false, error: "Esa sala no existe o ya cerró." };
  return openRound(sql, input.code, input.playerId, "results", num(room.round_num) + 1);
}

export async function replayGame(input: { code: string; playerId: string }): Promise<Result> {
  const sql = await getSql();
  const room = await readRoom(sql, input.code);
  if (!room) return { ok: false, error: "Esa sala no existe o ya cerró." };
  if (room.host_id !== input.playerId) {
    return failOrSnap(sql, input.code, input.playerId, "Solo el anfitrión puede volver a jugar.");
  }
  await sql.query(`delete from round_points where room_code = $1`, [input.code]);
  await sql.query(`delete from votes where room_code = $1`, [input.code]);
  await sql.query(`delete from overrides where room_code = $1`, [input.code]);
  await sql.query(`delete from answers where room_code = $1`, [input.code]);
  await sql.query(`update players set score = 0, draft_seq = 0 where room_code = $1`, [input.code]);
  await sql.query(
    `update rooms
        set phase = 'lobby',
            round_num = 0,
            letter = null,
            ends_at = null,
            stopped_by = null,
            used_letters = '[]'::jsonb,
            revision = revision + 1
      where code = $1 and host_id = $2 and phase in ('results', 'final')`,
    [input.code, input.playerId],
  );
  return okSnap(sql, input.code, input.playerId);
}
