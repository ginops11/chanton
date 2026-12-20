//#region node_modules/.nitro/vite/services/ssr/assets/rules-BEIi9fg1.js
var LETTERS = [
	"A",
	"B",
	"C",
	"D",
	"E",
	"F",
	"G",
	"H",
	"I",
	"J",
	"K",
	"L",
	"M",
	"N",
	"Ñ",
	"O",
	"P",
	"Q",
	"R",
	"S",
	"T",
	"U",
	"V",
	"W",
	"X",
	"Y",
	"Z"
];
var HARD_LETTERS = [
	"K",
	"W",
	"X",
	"Ñ"
];
var LETTER_SET = new Set(LETTERS);
/** Keep only real alphabet letters, drop duplicates, and never exclude the whole deck. */
function cleanExcluded(letters) {
	const seen = /* @__PURE__ */ new Set();
	const out = [];
	const max = LETTERS.length - 8;
	for (const raw of letters) {
		const letter = String(raw).trim().toLocaleUpperCase("es");
		if (!LETTER_SET.has(letter) || seen.has(letter)) continue;
		seen.add(letter);
		out.push(letter);
		if (out.length >= max) break;
	}
	return out;
}
var CATALOG = [
	"Nombre",
	"Apellido",
	"País",
	"Ciudad",
	"Animal",
	"Fruta",
	"Color",
	"Comida",
	"Objeto",
	"Profesión",
	"Marca",
	"Famoso",
	"Película",
	"Personaje",
	"Equipo deportivo"
];
var DEFAULT_CATEGORIES = CATALOG.slice(0, 8);
/** Lowercase, collapse spaces, strip accents — but keep ñ as its own letter. */
function fold(input) {
	return input.trim().replace(/\s+/g, " ").toLowerCase().replace(/ñ/g, "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\u0001/g, "ñ");
}
/** Comparison key: folded, edge punctuation removed, internal spaces kept. */
function canon(input) {
	return fold(input).replace(/^[^a-zñ0-9]+/, "").replace(/[^a-zñ0-9]+$/, "");
}
function startsWithLetter(answer, letter) {
	const word = canon(answer);
	const initial = fold(letter);
	if (!word || !initial) return false;
	return word.startsWith(initial);
}
function cleanName(raw) {
	return raw.replace(/[\u0000-\u001f<>]/g, "").trim().replace(/\s+/g, " ").slice(0, 20);
}
function cleanAnswer(raw) {
	return raw.replace(/[\u0000-\u001f<>]/g, "").trim().replace(/\s+/g, " ").slice(0, 48);
}
function cleanCategory(raw) {
	return raw.replace(/[\u0000-\u001f<>]/g, "").trim().replace(/\s+/g, " ").slice(0, 22);
}
function kindLabel(kind) {
	switch (kind) {
		case "empty": return "Vacía";
		case "letter": return "No empieza con la letra";
		case "invalid": return "No vale";
		case "unique": return "Única";
		case "shared": return "Repetida";
	}
}
function judge(opts) {
	const result = {};
	for (const pid of opts.playerIds) {
		result[pid] = {};
		for (const cat of opts.categories) result[pid][cat] = {
			kind: "empty",
			points: 0
		};
	}
	for (const cat of opts.categories) {
		const pending = [];
		for (const pid of opts.playerIds) {
			const text = opts.answers[pid]?.[cat] ?? "";
			const key = canon(text);
			if (!key) {
				result[pid][cat] = {
					kind: "empty",
					points: 0
				};
				continue;
			}
			if (!startsWithLetter(text, opts.letter)) {
				result[pid][cat] = {
					kind: "letter",
					points: 0
				};
				continue;
			}
			let up = 0;
			let down = 0;
			for (const vote of opts.votes) {
				if (vote.category !== cat || vote.targetId !== pid || vote.voterId === pid) continue;
				if (vote.vote === "up") up += 1;
				else down += 1;
			}
			let rejected = down > up && down > 0;
			const override = opts.overrides.find((o) => o.category === cat && o.targetId === pid);
			if (override?.status === "invalid") rejected = true;
			if (override?.status === "valid") rejected = false;
			if (rejected) {
				result[pid][cat] = {
					kind: "invalid",
					points: 0
				};
				continue;
			}
			pending.push({
				playerId: pid,
				key
			});
		}
		const groups = /* @__PURE__ */ new Map();
		for (const row of pending) {
			const list = groups.get(row.key) ?? [];
			list.push(row.playerId);
			groups.set(row.key, list);
		}
		for (const ids of groups.values()) {
			const shared = ids.length > 1;
			for (const id of ids) result[id][cat] = {
				kind: shared ? "shared" : "unique",
				points: shared ? opts.sharedPoints : opts.uniquePoints
			};
		}
	}
	return result;
}
function awardsFromJudge(board) {
	const rows = [];
	for (const [playerId, cats] of Object.entries(board)) for (const [category, cell] of Object.entries(cats)) rows.push({
		playerId,
		category,
		points: cell.points
	});
	return rows;
}
function rankPlayers(players) {
	const sorted = [...players].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, "es"));
	let rank = 0;
	let prev = Number.POSITIVE_INFINITY;
	return sorted.map((player, index) => {
		if (player.score !== prev) rank = index + 1;
		prev = player.score;
		return {
			...player,
			rank
		};
	});
}
function pickLetter(used, excluded = [], random = Math.random) {
	const skip = new Set(cleanExcluded(excluded));
	const allowed = (letter) => !skip.has(letter);
	let pool = LETTERS.filter((letter) => !used.includes(letter) && allowed(letter));
	let base = used;
	if (pool.length === 0) {
		const last = used[used.length - 1];
		pool = LETTERS.filter((letter) => letter !== last && allowed(letter));
		base = [];
	}
	const index = Math.min(pool.length - 1, Math.floor(random() * pool.length));
	const letter = pool[index] ?? "A";
	return {
		letter,
		used: [...base, letter]
	};
}
function sumAwards(awarded, playerId) {
	return awarded.filter((row) => row.playerId === playerId).reduce((sum, row) => sum + row.points, 0);
}
//#endregion
export { awardsFromJudge as a, cleanExcluded as c, judge as d, kindLabel as f, sumAwards as h, LETTERS as i, cleanName as l, rankPlayers as m, DEFAULT_CATEGORIES as n, cleanAnswer as o, pickLetter as p, HARD_LETTERS as r, cleanCategory as s, CATALOG as t, fold as u };
