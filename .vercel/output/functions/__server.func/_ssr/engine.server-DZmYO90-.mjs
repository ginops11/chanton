import { a as awardsFromJudge, c as cleanExcluded, d as judge, l as cleanName, n as DEFAULT_CATEGORIES, o as cleanAnswer, p as pickLetter, r as HARD_LETTERS, s as cleanCategory, u as fold } from "./rules-BEIi9fg1.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/types-c8Lec0DY.js
var NEED_NAME = "need-name";
//#endregion
//#region node_modules/.nitro/vite/services/ssr/assets/engine.server-DZmYO90-.js
var _0002_chanton_default = "-- CHANTÓN rooms. Rows are unowned party state keyed by a short room code.\n-- Nicknames and answers expire with the room (24h). No accounts.\n\ncreate table if not exists rooms (\n  code text primary key,\n  host_id text not null,\n  phase text not null default 'lobby',\n  round_num int not null default 0,\n  total_rounds int not null default 3,\n  seconds int not null default 60,\n  end_mode text not null default 'either',\n  categories jsonb not null,\n  unique_points int not null default 100,\n  shared_points int not null default 50,\n  avoid_hard boolean not null default true,\n  letter text,\n  used_letters jsonb not null default '[]'::jsonb,\n  ends_at timestamptz,\n  stopped_by text,\n  revision int not null default 1,\n  created_at timestamptz not null default now()\n);\n\ncreate table if not exists players (\n  room_code text not null references rooms (code) on delete cascade,\n  id text not null,\n  name text not null,\n  color_idx int not null default 0,\n  score int not null default 0,\n  draft_seq int not null default 0,\n  joined_at timestamptz not null default now(),\n  last_seen timestamptz not null default now(),\n  primary key (room_code, id)\n);\n\ncreate table if not exists answers (\n  room_code text not null references rooms (code) on delete cascade,\n  round_num int not null,\n  player_id text not null,\n  category text not null,\n  text text not null default '',\n  primary key (room_code, round_num, player_id, category)\n);\n\ncreate table if not exists votes (\n  room_code text not null references rooms (code) on delete cascade,\n  round_num int not null,\n  category text not null,\n  target_id text not null,\n  voter_id text not null,\n  vote text not null,\n  primary key (room_code, round_num, category, target_id, voter_id)\n);\n\ncreate table if not exists overrides (\n  room_code text not null references rooms (code) on delete cascade,\n  round_num int not null,\n  category text not null,\n  target_id text not null,\n  status text not null,\n  primary key (room_code, round_num, category, target_id)\n);\n\ncreate table if not exists round_points (\n  room_code text not null references rooms (code) on delete cascade,\n  round_num int not null,\n  player_id text not null,\n  category text not null,\n  points int not null,\n  primary key (room_code, round_num, player_id, category)\n);\n";
var _0003_excluded_letters_default = "-- Host-chosen letters that the draw skips. Existing rooms keep the old switch:\n-- avoid_hard true stays on K, W, X and Ñ; false means every letter can appear.\n\nalter table rooms\n  add column if not exists excluded_letters jsonb not null default '[\"K\",\"W\",\"X\",\"Ñ\"]'::jsonb;\n\nupdate rooms\n   set excluded_letters = '[]'::jsonb\n where avoid_hard = false;\n";
/**
* Migration bookkeeping shared by the two appliers — `scripts/migrate.mjs`
* (deploy, `readdir`) and `src/lib/db.ts` (PGLite preview, `import.meta.glob`).
*
* Applied files are keyed by BASENAME, so the same file applies once no matter
* which directory it is globbed from. That is what makes the auth schema safe to
* copy from `migrations/auth/` into `migrations/` when an app turns sign-in on:
* a database that already has `0001_auth.sql` will not re-run it.
*
* Neither applier descends into subdirectories, so `migrations/auth/*.sql` is
* out of scope for both until it is copied up.
*/
/**
* The `_migrations` key for a migration path (or bare filename).
* @param {string} path
* @returns {string}
*/
function migrationName(path) {
	return path.split("/").pop() ?? path;
}
/**
* @param {string} path
* @returns {boolean}
*/
function isMigrationFile(path) {
	return path.endsWith(".sql");
}
/**
* Migrations in `paths` that are not yet in `applied`, in apply order.
* Non-`.sql` entries (a `readdir` also yields `migrations/auth/`) are dropped.
* @param {Iterable<string>} paths
* @param {Iterable<string>} applied
* @returns {Array<{ name: string, path: string }>}
*/
function pendingMigrations(paths, applied) {
	const done = new Set(applied);
	return [...paths].filter(isMigrationFile).map((path) => ({
		name: migrationName(path),
		path
	})).sort((a, b) => a.name.localeCompare(b.name)).filter(({ name }) => !done.has(name));
}
var rawDatabaseUrl = typeof process !== "undefined" ? process.env.DATABASE_URL : void 0;
var databaseUrl = rawDatabaseUrl && rawDatabaseUrl.trim() ? rawDatabaseUrl : void 0;
/**
* Active backend: real **Neon** when `DATABASE_URL` is set (deployed / configured
* sandbox), otherwise a local embedded **PGLite** (Postgres compiled to WASM) so
* the app has a working database even with nothing configured — the live preview
* included. Swap in Neon later by just setting `DATABASE_URL`; no code changes.
*/
var dbSource = databaseUrl ? "neon" : "pglite";
/**
* Init state lives on globalThis as promises: dev HMR creates new instances of
* this module, and two instances racing module-level state would open a second
* pool or run two concurrent PGLite migration passes (whose duplicate
* `_migrations` insert rejects — and would get memoized, poisoning every later
* `getSql()`). A failed init clears its slot so the next call retries.
*/
var globalRef = globalThis;
/**
* Result-type parity: Postgres sends every value as text plus a type OID — the
* JS value is the DRIVER's parsing choice, and pg and PGLite disagree (pg:
* int8 -> string, date -> local-midnight Date; PGLite: int8 -> BigInt, which
* JSON.stringify rejects, date -> UTC Date). Normalize both so preview and
* production return identical, JSON-safe shapes:
*   int8/bigint (incl. count(*)) -> number (past 2^53 loses precision — cast
*                                   `::text` if you ever need huge integers)
*   date                         -> 'YYYY-MM-DD' string
*   interval                     -> Postgres interval text
* numeric already comes back as a string on both (arbitrary precision).
*/
var OID_INT8 = 20;
var OID_DATE = 1082;
var OID_INTERVAL = 1186;
var identity = (v) => v;
/** Wrap a query runner in the tagged-template + `.query()` `Sql` surface. */
function toSql(run) {
	const sql = (async (strings, ...values) => {
		let text = strings[0];
		for (let i = 0; i < values.length; i += 1) text += `$${i + 1}${strings[i + 1]}`;
		return run(text, values);
	});
	sql.query = (text, params = []) => run(text, params);
	return sql;
}
function createNeonSql() {
	globalRef.__pgSqlPromise__ ??= (async () => {
		const { Pool, types } = await import("../_libs/pg.mjs").then((n) => n.t);
		types.setTypeParser(OID_INT8, Number);
		types.setTypeParser(OID_DATE, identity);
		types.setTypeParser(OID_INTERVAL, identity);
		const pool = new Pool({ connectionString: databaseUrl });
		return toSql(async (text, params) => {
			return (await pool.query(text, params)).rows;
		});
	})().catch((err) => {
		globalRef.__pgSqlPromise__ = void 0;
		throw err;
	});
	return globalRef.__pgSqlPromise__;
}
async function createPgliteSql() {
	globalRef.__pgliteInstance__ ??= (async () => {
		const { PGlite } = await import("../_libs/electric-sql__pglite.mjs").then((n) => n.t);
		const pg = new PGlite({ parsers: {
			[OID_INT8]: Number,
			[OID_DATE]: identity,
			[OID_INTERVAL]: identity
		} });
		await pg.waitReady;
		await pg.exec("create table if not exists _migrations (name text primary key, applied_at timestamptz not null default now())");
		return pg;
	})().catch((err) => {
		globalRef.__pgliteInstance__ = void 0;
		throw err;
	});
	const pg = await globalRef.__pgliteInstance__;
	const migrate = async () => {
		const migrations = /* #__PURE__ */ Object.assign({
			"/migrations/0002_chanton.sql": _0002_chanton_default,
			"/migrations/0003_excluded_letters.sql": _0003_excluded_letters_default
		});
		const done = (await pg.query("select name from _migrations")).rows.map((r) => r.name);
		for (const { name, path } of pendingMigrations(Object.keys(migrations), done)) await pg.transaction(async (tx) => {
			await tx.exec(migrations[path]);
			await tx.query("insert into _migrations (name) values ($1)", [name]);
		});
	};
	const pass = (globalRef.__pgliteMigrateChain__ ?? Promise.resolve()).catch(() => void 0).then(migrate);
	globalRef.__pgliteMigrateChain__ = pass;
	await pass;
	return toSql(async (text, params) => {
		return (await pg.query(text, params)).rows;
	});
}
var sqlPromise = null;
async function createSql() {
	if (typeof window !== "undefined") throw new Error("@/lib/db is server-only — call getSql() from a createServerFn handler or a server route loader, never from client code.");
	return dbSource === "neon" ? createNeonSql() : createPgliteSql();
}
/**
* Get the shared, **server-only** SQL client. Neon when `DATABASE_URL` is set,
* otherwise the local PGLite fallback. Memoized — safe to call per request.
*
* Schema comes from `migrations/*.sql`, auto-applied before the first query on
* both backends — define tables there, never inline in server functions.
*/
function getSql() {
	sqlPromise ??= createSql().catch((err) => {
		sqlPromise = null;
		throw err;
	});
	return sqlPromise;
}
/**
* Finish DB bootstrap before the server handles traffic.
*
* - **PGLite** (preview / no `DATABASE_URL`): open the in-memory DB and apply
*   `migrations/*.sql`. Idempotent — concurrent callers share one promise.
* - **Neon**: no-op (pool is created lazily on first query).
*
* Vite `configureServer` awaits this at dev startup; production imports of this
* module kick it off immediately (see bottom of file).
*/
function ensureDbReady() {
	if (dbSource !== "pglite") return Promise.resolve();
	return getSql().then(() => void 0);
}
var globalBoot = globalThis;
if (typeof window === "undefined" && dbSource === "pglite") globalBoot.__pgBootstrapPromise__ ??= ensureDbReady().catch((err) => {
	globalBoot.__pgBootstrapPromise__ = void 0;
	console.error("[db] PGLite bootstrap failed:", err);
	throw err;
});
var ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
var STALE_SECS = 12;
var MAX_PLAYERS = 30;
function asStrings(value) {
	if (Array.isArray(value)) return value.map(String);
	if (typeof value === "string") try {
		const parsed = JSON.parse(value);
		if (Array.isArray(parsed)) return parsed.map(String);
	} catch {
		return [];
	}
	return [];
}
function num(value, fallback = 0) {
	if (typeof value === "number" && Number.isFinite(value)) return value;
	if (typeof value === "bigint") return Number(value);
	if (typeof value === "string" && value.trim() !== "") {
		const parsed = Number(value);
		if (Number.isFinite(parsed)) return parsed;
	}
	return fallback;
}
function numOrNull(value) {
	if (value === null || value === void 0) return null;
	return num(value);
}
function phaseOf(value) {
	if (value === "lobby" || value === "playing" || value === "validating" || value === "results" || value === "final") return value;
	return "lobby";
}
function endModeOf(value) {
	if (value === "stop" || value === "timer" || value === "either") return value;
	return "either";
}
async function freshCode(sql) {
	for (let attempt = 0; attempt < 6; attempt += 1) {
		const bytes = crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(4));
		const code = Array.from(bytes, (byte) => ALPHABET[byte % 32]).join("");
		if ((await sql.query("select code from rooms where code = $1", [code])).length === 0) return code;
	}
	return null;
}
async function readRoom(sql, code) {
	return (await sql.query(`select code, host_id, phase, round_num, total_rounds, seconds, end_mode,
            categories, unique_points, shared_points, excluded_letters, letter, used_letters,
            stopped_by, revision,
            (extract(epoch from ends_at) * 1000)::bigint as ends_ms,
            (extract(epoch from now()) * 1000)::bigint as now_ms
     from rooms where code = $1`, [code]))[0] ?? null;
}
async function expireTimer(sql, code) {
	await sql.query(`update rooms
        set phase = 'validating',
            stopped_by = null,
            revision = revision + 1
      where code = $1
        and phase = 'playing'
        and ends_at is not null
        and ends_at <= now()`, [code]);
}
async function transferHost(sql, code) {
	await sql.query(`update rooms r
        set host_id = nxt.id,
            revision = r.revision + 1
       from (
         select id from players
          where room_code = $1
            and last_seen > now() - make_interval(secs => $2)
          order by joined_at asc
          limit 1
       ) nxt
      where r.code = $1
        and r.host_id <> nxt.id
        and not exists (
          select 1 from players h
           where h.room_code = r.code
             and h.id = r.host_id
             and h.last_seen > now() - make_interval(secs => $2)
        )`, [code, STALE_SECS]);
}
async function loadSnapshot(sql, code, youId) {
	const room = await readRoom(sql, code);
	if (!room) return null;
	const phase = phaseOf(room.phase);
	const round = num(room.round_num);
	const categories = asStrings(room.categories);
	const serverNow = num(room.now_ms);
	const players = await sql.query(`select id, name, color_idx, score, draft_seq,
            (extract(epoch from last_seen) * 1000)::bigint as seen_ms
       from players
      where room_code = $1
      order by joined_at asc`, [code]);
	const answerRows = await sql.query(`select player_id, category, text from answers where room_code = $1 and round_num = $2`, [code, round]);
	const voteRows = await sql.query(`select category, target_id, voter_id, vote
       from votes where room_code = $1 and round_num = $2`, [code, round]);
	const overrideRows = await sql.query(`select category, target_id, status from overrides where room_code = $1 and round_num = $2`, [code, round]);
	const pointRows = await sql.query(`select player_id, category, points from round_points where room_code = $1 and round_num = $2`, [code, round]);
	const allAnswers = {};
	const filled = /* @__PURE__ */ new Map();
	for (const row of answerRows) {
		const bucket = allAnswers[row.player_id] ?? {};
		bucket[row.category] = row.text;
		allAnswers[row.player_id] = bucket;
		if (row.text.trim()) filled.set(row.player_id, (filled.get(row.player_id) ?? 0) + 1);
	}
	const reveal = phase === "validating" || phase === "results" || phase === "final";
	const answers = {};
	if (reveal) Object.assign(answers, allAnswers);
	else if (allAnswers[youId]) answers[youId] = allAnswers[youId];
	const you = players.find((player) => player.id === youId);
	const settings = {
		totalRounds: num(room.total_rounds, 3),
		seconds: num(room.seconds, 60),
		endMode: endModeOf(room.end_mode),
		categories,
		uniquePoints: num(room.unique_points, 100),
		sharedPoints: num(room.shared_points, 50),
		excludedLetters: cleanExcluded(asStrings(room.excluded_letters))
	};
	const votes = reveal ? voteRows.filter((row) => row.vote === "up" || row.vote === "down").map((row) => ({
		category: row.category,
		targetId: row.target_id,
		voterId: row.voter_id,
		vote: row.vote
	})) : [];
	const overrides = reveal ? overrideRows.filter((row) => row.status === "valid" || row.status === "invalid").map((row) => ({
		category: row.category,
		targetId: row.target_id,
		status: row.status
	})) : [];
	const awarded = pointRows.map((row) => ({
		playerId: row.player_id,
		category: row.category,
		points: num(row.points)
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
			score: num(player.score),
			connected: serverNow - num(player.seen_ms) < STALE_SECS * 1e3,
			isHost: player.id === room.host_id,
			filled: filled.get(player.id) ?? 0
		})),
		answers,
		votes,
		overrides,
		awarded
	};
}
async function failOrSnap(sql, code, youId, error) {
	if (!await loadSnapshot(sql, code, youId)) return {
		ok: false,
		error
	};
	return {
		ok: false,
		error
	};
}
async function okSnap(sql, code, youId) {
	const snapshot = await loadSnapshot(sql, code, youId);
	if (!snapshot) return {
		ok: false,
		error: "Esa sala no existe o ya cerró."
	};
	return {
		ok: true,
		snapshot
	};
}
function normalizeSettings(input) {
	const seen = /* @__PURE__ */ new Set();
	const categories = [];
	for (const raw of input.categories) {
		const category = cleanCategory(raw);
		if (!category) continue;
		const key = fold(category);
		if (seen.has(key)) continue;
		seen.add(key);
		categories.push(category);
	}
	if (categories.length < 3) return {
		ok: false,
		error: "Elige al menos 3 categorías."
	};
	if (categories.length > 12) return {
		ok: false,
		error: "Máximo 12 categorías."
	};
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
			excludedLetters: cleanExcluded(input.excludedLetters)
		}
	};
}
async function createRoom(input) {
	const name = cleanName(input.name);
	if (!name) return {
		ok: false,
		error: "Escribe tu nombre para crear la sala."
	};
	const sql = await getSql();
	await sql.query(`delete from rooms where created_at < now() - interval '24 hours'`);
	const code = await freshCode(sql);
	if (!code) return {
		ok: false,
		error: "No pude crear la sala. Intenta otra vez."
	};
	const categories = JSON.stringify(DEFAULT_CATEGORIES);
	const excluded = JSON.stringify(HARD_LETTERS);
	await sql.query(`insert into rooms (
       code, host_id, phase, round_num, total_rounds, seconds, end_mode,
       categories, unique_points, shared_points, excluded_letters, used_letters, revision
     ) values (
       $1, $2, 'lobby', 0, 3, 60, 'either', $3::jsonb, 100, 50, $4::jsonb, '[]'::jsonb, 1
     )`, [
		code,
		input.playerId,
		categories,
		excluded
	]);
	await sql.query(`insert into players (room_code, id, name, color_idx, score, draft_seq)
     values ($1, $2, $3, 0, 0, 0)`, [
		code,
		input.playerId,
		name
	]);
	return {
		ok: true,
		code
	};
}
async function syncRoom(input) {
	const sql = await getSql();
	if (!await readRoom(sql, input.code)) return {
		ok: false,
		error: "Esa sala no existe o ya cerró."
	};
	const name = input.name ? cleanName(input.name) : "";
	if ((await sql.query(`select id from players where room_code = $1 and id = $2`, [input.code, input.playerId])).length === 0) {
		if (!name) return {
			ok: false,
			error: NEED_NAME
		};
		const count = num((await sql.query(`select count(*)::int as n from players where room_code = $1`, [input.code]))[0]?.n);
		if (count >= MAX_PLAYERS) return {
			ok: false,
			error: `La sala está llena (máximo ${MAX_PLAYERS}).`
		};
		await sql.query(`insert into players (room_code, id, name, color_idx, score, draft_seq)
       values ($1, $2, $3, $4, 0, 0)`, [
			input.code,
			input.playerId,
			name,
			count % 8
		]);
	} else if (name) await sql.query(`update players set last_seen = now(), name = $3 where room_code = $1 and id = $2`, [
		input.code,
		input.playerId,
		name
	]);
	else await sql.query(`update players set last_seen = now() where room_code = $1 and id = $2`, [input.code, input.playerId]);
	await expireTimer(sql, input.code);
	await transferHost(sql, input.code);
	return okSnap(sql, input.code, input.playerId);
}
async function saveSettings(input) {
	const sql = await getSql();
	const normalized = normalizeSettings(input.settings);
	if (!normalized.ok) return failOrSnap(sql, input.code, input.playerId, normalized.error);
	const settings = normalized.settings;
	if ((await sql.query(`update rooms
        set total_rounds = $2,
            seconds = $3,
            end_mode = $4,
            categories = $5::jsonb,
            unique_points = $6,
            shared_points = $7,
            excluded_letters = $8::jsonb,
            revision = revision + 1
      where code = $1 and host_id = $9 and phase = 'lobby'`, [
		input.code,
		settings.totalRounds,
		settings.seconds,
		settings.endMode,
		JSON.stringify(settings.categories),
		settings.uniquePoints,
		settings.sharedPoints,
		JSON.stringify(settings.excludedLetters),
		input.playerId
	])).length === 0 && !await readRoom(sql, input.code)) return {
		ok: false,
		error: "Esa sala no existe o ya cerró."
	};
	const room = await readRoom(sql, input.code);
	if (room && (room.host_id !== input.playerId || phaseOf(room.phase) !== "lobby")) return failOrSnap(sql, input.code, input.playerId, "Solo el anfitrión cambia las reglas, y solo antes de empezar.");
	return okSnap(sql, input.code, input.playerId);
}
async function saveAnswers(input) {
	const sql = await getSql();
	const room = await readRoom(sql, input.code);
	if (!room) return {
		ok: false,
		error: "Esa sala no existe o ya cerró."
	};
	if (phaseOf(room.phase) !== "playing") return okSnap(sql, input.code, input.playerId);
	if ((await sql.query(`update players
        set draft_seq = $3, last_seen = now()
      where room_code = $1 and id = $2 and draft_seq < $3
      returning draft_seq`, [
		input.code,
		input.playerId,
		input.seq
	])).length === 0) return okSnap(sql, input.code, input.playerId);
	const categories = asStrings(room.categories);
	for (const category of categories) {
		const text = cleanAnswer(input.answers[category] ?? "");
		await sql.query(`insert into answers (room_code, round_num, player_id, category, text)
       values ($1, $2, $3, $4, $5)
       on conflict (room_code, round_num, player_id, category)
       do update set text = excluded.text`, [
			input.code,
			num(room.round_num),
			input.playerId,
			category,
			text
		]);
	}
	await sql.query(`update rooms set revision = revision + 1 where code = $1`, [input.code]);
	return okSnap(sql, input.code, input.playerId);
}
async function stopRound(input) {
	const sql = await getSql();
	const room = await readRoom(sql, input.code);
	if (!room) return {
		ok: false,
		error: "Esa sala no existe o ya cerró."
	};
	if (endModeOf(room.end_mode) === "timer") return failOrSnap(sql, input.code, input.playerId, "Esta ronda solo la cierra el reloj.");
	if ((await sql.query(`select id from players where room_code = $1 and id = $2`, [input.code, input.playerId])).length === 0) return {
		ok: false,
		error: "No estás en esta sala."
	};
	await sql.query(`update rooms
        set phase = 'validating',
            stopped_by = $2,
            revision = revision + 1
      where code = $1 and phase = 'playing'`, [input.code, input.playerId]);
	return okSnap(sql, input.code, input.playerId);
}
async function castVote(input) {
	const sql = await getSql();
	const room = await readRoom(sql, input.code);
	if (!room) return {
		ok: false,
		error: "Esa sala no existe o ya cerró."
	};
	if (phaseOf(room.phase) !== "validating") return okSnap(sql, input.code, input.playerId);
	if (input.playerId === input.targetId) return failOrSnap(sql, input.code, input.playerId, "No puedes votar tu propia respuesta.");
	const round = num(room.round_num);
	if (input.vote === null) await sql.query(`delete from votes
        where room_code = $1 and round_num = $2 and category = $3 and target_id = $4 and voter_id = $5`, [
		input.code,
		round,
		input.category,
		input.targetId,
		input.playerId
	]);
	else await sql.query(`insert into votes (room_code, round_num, category, target_id, voter_id, vote)
       values ($1, $2, $3, $4, $5, $6)
       on conflict (room_code, round_num, category, target_id, voter_id)
       do update set vote = excluded.vote`, [
		input.code,
		round,
		input.category,
		input.targetId,
		input.playerId,
		input.vote
	]);
	await sql.query(`update rooms set revision = revision + 1 where code = $1`, [input.code]);
	return okSnap(sql, input.code, input.playerId);
}
async function setOverride(input) {
	const sql = await getSql();
	const room = await readRoom(sql, input.code);
	if (!room) return {
		ok: false,
		error: "Esa sala no existe o ya cerró."
	};
	if (room.host_id !== input.playerId) return failOrSnap(sql, input.code, input.playerId, "Solo el anfitrión decide los desacuerdos.");
	if (phaseOf(room.phase) !== "validating") return okSnap(sql, input.code, input.playerId);
	const round = num(room.round_num);
	if (input.status === null) await sql.query(`delete from overrides
        where room_code = $1 and round_num = $2 and category = $3 and target_id = $4`, [
		input.code,
		round,
		input.category,
		input.targetId
	]);
	else await sql.query(`insert into overrides (room_code, round_num, category, target_id, status)
       values ($1, $2, $3, $4, $5)
       on conflict (room_code, round_num, category, target_id)
       do update set status = excluded.status`, [
		input.code,
		round,
		input.category,
		input.targetId,
		input.status
	]);
	await sql.query(`update rooms set revision = revision + 1 where code = $1`, [input.code]);
	return okSnap(sql, input.code, input.playerId);
}
async function writeScores(sql, code, round, awarded) {
	if (awarded.length === 0) return;
	const values = [];
	const chunks = [];
	for (const row of awarded) {
		const base = values.length;
		chunks.push(`($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5})`);
		values.push(code, round, row.playerId, row.category, row.points);
	}
	await sql.query(`with ins as (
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
        and p.id = agg.player_id`, values);
}
async function closeRound(input) {
	const sql = await getSql();
	const room = await readRoom(sql, input.code);
	if (!room) return {
		ok: false,
		error: "Esa sala no existe o ya cerró."
	};
	if (room.host_id !== input.playerId) return failOrSnap(sql, input.code, input.playerId, "Solo el anfitrión cierra la validación.");
	if (phaseOf(room.phase) !== "validating") return okSnap(sql, input.code, input.playerId);
	const round = num(room.round_num);
	const categories = asStrings(room.categories);
	const players = await sql.query(`select id from players where room_code = $1 order by joined_at asc`, [input.code]);
	const answerRows = await sql.query(`select player_id, category, text from answers where room_code = $1 and round_num = $2`, [input.code, round]);
	const voteRows = await sql.query(`select category, target_id, voter_id, vote from votes where room_code = $1 and round_num = $2`, [input.code, round]);
	const overrideRows = await sql.query(`select category, target_id, status from overrides where room_code = $1 and round_num = $2`, [input.code, round]);
	const answers = {};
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
		votes: voteRows.filter((row) => row.vote === "up" || row.vote === "down").map((row) => ({
			category: row.category,
			targetId: row.target_id,
			voterId: row.voter_id,
			vote: row.vote
		})),
		overrides: overrideRows.filter((row) => row.status === "valid" || row.status === "invalid").map((row) => ({
			category: row.category,
			targetId: row.target_id,
			status: row.status
		})),
		uniquePoints: num(room.unique_points, 100),
		sharedPoints: num(room.shared_points, 50)
	});
	await writeScores(sql, input.code, round, awardsFromJudge(board));
	const nextPhase = round >= num(room.total_rounds) ? "final" : "results";
	await sql.query(`update rooms
        set phase = $2, revision = revision + 1
      where code = $1 and phase = 'validating' and host_id = $3`, [
		input.code,
		nextPhase,
		input.playerId
	]);
	return okSnap(sql, input.code, input.playerId);
}
async function openRound(sql, code, playerId, fromPhase, round) {
	const room = await readRoom(sql, code);
	if (!room) return {
		ok: false,
		error: "Esa sala no existe o ya cerró."
	};
	if (room.host_id !== playerId) return failOrSnap(sql, code, playerId, "Solo el anfitrión pasa de ronda.");
	if (phaseOf(room.phase) !== fromPhase) return okSnap(sql, code, playerId);
	const settings = normalizeSettings({
		totalRounds: num(room.total_rounds, 3),
		seconds: num(room.seconds, 60),
		endMode: endModeOf(room.end_mode),
		categories: asStrings(room.categories),
		uniquePoints: num(room.unique_points, 100),
		sharedPoints: num(room.shared_points, 50),
		excludedLetters: cleanExcluded(asStrings(room.excluded_letters))
	});
	if (!settings.ok) return failOrSnap(sql, code, playerId, settings.error);
	const drawn = pickLetter(asStrings(room.used_letters), settings.settings.excludedLetters);
	const timed = settings.settings.endMode !== "stop" && settings.settings.seconds > 0;
	await sql.query(`update rooms
        set phase = 'playing',
            round_num = $2,
            letter = $3,
            used_letters = $4::jsonb,
            ends_at = case when $5::boolean then now() + make_interval(secs => $6) else null end,
            stopped_by = null,
            revision = revision + 1
      where code = $1 and host_id = $7 and phase = $8`, [
		code,
		round,
		drawn.letter,
		JSON.stringify(drawn.used),
		timed,
		settings.settings.seconds,
		playerId,
		fromPhase
	]);
	return okSnap(sql, code, playerId);
}
async function startGame(input) {
	return openRound(await getSql(), input.code, input.playerId, "lobby", 1);
}
async function nextRound(input) {
	const sql = await getSql();
	const room = await readRoom(sql, input.code);
	if (!room) return {
		ok: false,
		error: "Esa sala no existe o ya cerró."
	};
	return openRound(sql, input.code, input.playerId, "results", num(room.round_num) + 1);
}
async function replayGame(input) {
	const sql = await getSql();
	const room = await readRoom(sql, input.code);
	if (!room) return {
		ok: false,
		error: "Esa sala no existe o ya cerró."
	};
	if (room.host_id !== input.playerId) return failOrSnap(sql, input.code, input.playerId, "Solo el anfitrión puede volver a jugar.");
	await sql.query(`delete from round_points where room_code = $1`, [input.code]);
	await sql.query(`delete from votes where room_code = $1`, [input.code]);
	await sql.query(`delete from overrides where room_code = $1`, [input.code]);
	await sql.query(`delete from answers where room_code = $1`, [input.code]);
	await sql.query(`update players set score = 0, draft_seq = 0 where room_code = $1`, [input.code]);
	await sql.query(`update rooms
        set phase = 'lobby',
            round_num = 0,
            letter = null,
            ends_at = null,
            stopped_by = null,
            used_letters = '[]'::jsonb,
            revision = revision + 1
      where code = $1 and host_id = $2 and phase in ('results', 'final')`, [input.code, input.playerId]);
	return okSnap(sql, input.code, input.playerId);
}
//#endregion
export { castVote, closeRound, createRoom, nextRound, replayGame, saveAnswers, saveSettings, setOverride, startGame, stopRound, syncRoom };
