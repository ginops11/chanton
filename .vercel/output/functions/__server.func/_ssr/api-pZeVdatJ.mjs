import { n as TSS_SERVER_FUNCTION, t as createServerFn } from "./ssr.mjs";
import { a as object, c as union, i as number, n as array, o as record, r as literal, s as string, t as _enum } from "../_libs/zod.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/api-pZeVdatJ.js
var createServerRpc = (serverFnMeta, splitImportFn) => {
	const url = "/_serverFn/" + serverFnMeta.id;
	return Object.assign(splitImportFn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var playerId = string().regex(/^p_[a-z0-9]{12}$/);
var roomCode = string().regex(/^[A-Z0-9]{4}$/);
var settingsSchema = object({
	totalRounds: number().int().min(1).max(8),
	seconds: union([
		literal(0),
		literal(30),
		literal(45),
		literal(60),
		literal(90),
		literal(120)
	]),
	endMode: _enum([
		"stop",
		"timer",
		"either"
	]),
	categories: array(string().min(1).max(22)).min(1).max(12),
	uniquePoints: number().int().min(10).max(200),
	sharedPoints: number().int().min(0).max(200),
	excludedLetters: array(string().min(1).max(2)).max(27)
});
var syncSchema = object({
	code: roomCode,
	playerId,
	name: string().max(24).optional()
});
var createSchema = object({
	playerId,
	name: string().min(1).max(24)
});
var settingsInput = object({
	code: roomCode,
	playerId,
	settings: settingsSchema
});
var answersInput = object({
	code: roomCode,
	playerId,
	seq: number().int().positive().max(1e6),
	answers: record(string().max(24), string().max(48))
});
var stopSchema = object({
	code: roomCode,
	playerId
});
var voteSchema = object({
	code: roomCode,
	playerId,
	category: string().min(1).max(22),
	targetId: playerId,
	vote: _enum(["up", "down"]).nullable()
});
var overrideSchema = object({
	code: roomCode,
	playerId,
	category: string().min(1).max(22),
	targetId: playerId,
	status: _enum(["valid", "invalid"]).nullable()
});
var hostSchema = object({
	code: roomCode,
	playerId
});
function roomError(error) {
	return `La sala no respondió. ${`${error instanceof Error ? error.name : typeof error}: ${error instanceof Error ? error.message : String(error)}`.replace(/postgres(?:ql)?:\/\/\S+/gi, "[db]").replace(/\s+/g, " ").trim().slice(0, 180)}`;
}
async function run(fn) {
	try {
		return await fn();
	} catch (error) {
		console.error("[chanton]", error);
		return {
			ok: false,
			error: roomError(error)
		};
	}
}
var createRoom_createServerFn_handler = createServerRpc({
	id: "98c86aaeeed087c03ada4fb5a01da46a72bb3582a473ef0bf678a432d76167d9",
	name: "createRoom",
	filename: "src/lib/game/api.ts"
}, (opts) => createRoom.__executeServer(opts));
var createRoom = createServerFn({ method: "POST" }).validator((data) => data).handler(createRoom_createServerFn_handler, async ({ data }) => {
	const parsed = createSchema.safeParse(data);
	if (!parsed.success) return {
		ok: false,
		error: "Escribe tu nombre para crear la sala."
	};
	return await run(async () => {
		const { createRoom: create } = await import("./engine.server-DZmYO90-.mjs");
		return create(parsed.data);
	});
});
var syncRoom_createServerFn_handler = createServerRpc({
	id: "41ecb9d295db92461391c984e24e51e1245250f7968fa5cae9873a728a05baf8",
	name: "syncRoom",
	filename: "src/lib/game/api.ts"
}, (opts) => syncRoom.__executeServer(opts));
var syncRoom = createServerFn({ method: "POST" }).validator((data) => data).handler(syncRoom_createServerFn_handler, async ({ data }) => {
	const parsed = syncSchema.safeParse(data);
	if (!parsed.success) return {
		ok: false,
		error: "Esa sala no es válida."
	};
	return await run(async () => {
		const { syncRoom: sync } = await import("./engine.server-DZmYO90-.mjs");
		return sync(parsed.data);
	});
});
var saveSettings_createServerFn_handler = createServerRpc({
	id: "7883a392ab0dedee7d3295cdc714b407edf3d9f7a61bf1753a43ca217c2331a0",
	name: "saveSettings",
	filename: "src/lib/game/api.ts"
}, (opts) => saveSettings.__executeServer(opts));
var saveSettings = createServerFn({ method: "POST" }).validator((data) => data).handler(saveSettings_createServerFn_handler, async ({ data }) => {
	const parsed = settingsInput.safeParse(data);
	if (!parsed.success) return {
		ok: false,
		error: "Esas reglas no se pueden guardar."
	};
	return await run(async () => {
		const { saveSettings: save } = await import("./engine.server-DZmYO90-.mjs");
		return save(parsed.data);
	});
});
var saveAnswers_createServerFn_handler = createServerRpc({
	id: "c004b72d71956fc84233a09f081aca9ee51168bd9e9f71a8e8ce0c5f5350130a",
	name: "saveAnswers",
	filename: "src/lib/game/api.ts"
}, (opts) => saveAnswers.__executeServer(opts));
var saveAnswers = createServerFn({ method: "POST" }).validator((data) => data).handler(saveAnswers_createServerFn_handler, async ({ data }) => {
	const parsed = answersInput.safeParse(data);
	if (!parsed.success) return {
		ok: false,
		error: "No pude guardar esa respuesta."
	};
	return await run(async () => {
		const { saveAnswers: save } = await import("./engine.server-DZmYO90-.mjs");
		return save(parsed.data);
	});
});
var stopRound_createServerFn_handler = createServerRpc({
	id: "ca837567bc531a86f5514da1ad9a24ddce86905ef15f6d2c622710879ac9256b",
	name: "stopRound",
	filename: "src/lib/game/api.ts"
}, (opts) => stopRound.__executeServer(opts));
var stopRound = createServerFn({ method: "POST" }).validator((data) => data).handler(stopRound_createServerFn_handler, async ({ data }) => {
	const parsed = stopSchema.safeParse(data);
	if (!parsed.success) return {
		ok: false,
		error: "No pude parar la ronda."
	};
	return await run(async () => {
		const { stopRound: stop } = await import("./engine.server-DZmYO90-.mjs");
		return stop(parsed.data);
	});
});
var castVote_createServerFn_handler = createServerRpc({
	id: "88ad736856ff141340e83bbbe379ae25d0e920b23a86b8b673b55b1db0b09401",
	name: "castVote",
	filename: "src/lib/game/api.ts"
}, (opts) => castVote.__executeServer(opts));
var castVote = createServerFn({ method: "POST" }).validator((data) => data).handler(castVote_createServerFn_handler, async ({ data }) => {
	const parsed = voteSchema.safeParse(data);
	if (!parsed.success) return {
		ok: false,
		error: "Ese voto no es válido."
	};
	return await run(async () => {
		const { castVote: vote } = await import("./engine.server-DZmYO90-.mjs");
		return vote(parsed.data);
	});
});
var setOverride_createServerFn_handler = createServerRpc({
	id: "9c6107b16aa92a71aff427c16d55dc7b62b4ef9c401dcaab74aecca5618dd9e1",
	name: "setOverride",
	filename: "src/lib/game/api.ts"
}, (opts) => setOverride.__executeServer(opts));
var setOverride = createServerFn({ method: "POST" }).validator((data) => data).handler(setOverride_createServerFn_handler, async ({ data }) => {
	const parsed = overrideSchema.safeParse(data);
	if (!parsed.success) return {
		ok: false,
		error: "No pude guardar la decisión."
	};
	return await run(async () => {
		const { setOverride: set } = await import("./engine.server-DZmYO90-.mjs");
		return set(parsed.data);
	});
});
var closeRound_createServerFn_handler = createServerRpc({
	id: "b2c048c9799561630a86126e0945a259ce7829f127e8b87d8f279c690a968ecb",
	name: "closeRound",
	filename: "src/lib/game/api.ts"
}, (opts) => closeRound.__executeServer(opts));
var closeRound = createServerFn({ method: "POST" }).validator((data) => data).handler(closeRound_createServerFn_handler, async ({ data }) => {
	const parsed = hostSchema.safeParse(data);
	if (!parsed.success) return {
		ok: false,
		error: "No pude cerrar la ronda."
	};
	return await run(async () => {
		const { closeRound: close } = await import("./engine.server-DZmYO90-.mjs");
		return close(parsed.data);
	});
});
var startGame_createServerFn_handler = createServerRpc({
	id: "a3b039e599b68e411fdca1fbe510c16f43f3bd17b4bb8fb0d1eaf1f9852a03e3",
	name: "startGame",
	filename: "src/lib/game/api.ts"
}, (opts) => startGame.__executeServer(opts));
var startGame = createServerFn({ method: "POST" }).validator((data) => data).handler(startGame_createServerFn_handler, async ({ data }) => {
	const parsed = hostSchema.safeParse(data);
	if (!parsed.success) return {
		ok: false,
		error: "No pude empezar."
	};
	return await run(async () => {
		const { startGame: start } = await import("./engine.server-DZmYO90-.mjs");
		return start(parsed.data);
	});
});
var nextRound_createServerFn_handler = createServerRpc({
	id: "7d0ad78dd585f29435c299904701c6c838b407dbc735e415c46ffe3901ab83d9",
	name: "nextRound",
	filename: "src/lib/game/api.ts"
}, (opts) => nextRound.__executeServer(opts));
var nextRound = createServerFn({ method: "POST" }).validator((data) => data).handler(nextRound_createServerFn_handler, async ({ data }) => {
	const parsed = hostSchema.safeParse(data);
	if (!parsed.success) return {
		ok: false,
		error: "No pude pasar de ronda."
	};
	return await run(async () => {
		const { nextRound: next } = await import("./engine.server-DZmYO90-.mjs");
		return next(parsed.data);
	});
});
var replayGame_createServerFn_handler = createServerRpc({
	id: "c192c10d045dd7a905a23e58f18cdd2fa0b980dc6a857f958796b87b87126dca",
	name: "replayGame",
	filename: "src/lib/game/api.ts"
}, (opts) => replayGame.__executeServer(opts));
var replayGame = createServerFn({ method: "POST" }).validator((data) => data).handler(replayGame_createServerFn_handler, async ({ data }) => {
	const parsed = hostSchema.safeParse(data);
	if (!parsed.success) return {
		ok: false,
		error: "No pude reiniciar."
	};
	return await run(async () => {
		const { replayGame: replay } = await import("./engine.server-DZmYO90-.mjs");
		return replay(parsed.data);
	});
});
//#endregion
export { castVote_createServerFn_handler, closeRound_createServerFn_handler, createRoom_createServerFn_handler, nextRound_createServerFn_handler, replayGame_createServerFn_handler, saveAnswers_createServerFn_handler, saveSettings_createServerFn_handler, setOverride_createServerFn_handler, startGame_createServerFn_handler, stopRound_createServerFn_handler, syncRoom_createServerFn_handler };
