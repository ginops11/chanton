import type { AwardView, OverrideView, VoteView } from "./types";

export const LETTERS = [
  "A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "Ñ",
  "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z",
] as const;

export const HARD_LETTERS = ["K", "W", "X", "Ñ"] as const;

/** A full game is 8 rounds, so the draw always keeps at least that many letters. */
export const MIN_DRAW_LETTERS = 8;

const LETTER_SET = new Set<string>(LETTERS);

/** Keep only real alphabet letters, drop duplicates, and never exclude the whole deck. */
export function cleanExcluded(letters: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const max = LETTERS.length - MIN_DRAW_LETTERS;
  for (const raw of letters) {
    const letter = String(raw).trim().toLocaleUpperCase("es");
    if (!LETTER_SET.has(letter) || seen.has(letter)) continue;
    seen.add(letter);
    out.push(letter);
    if (out.length >= max) break;
  }
  return out;
}

export const CATALOG = [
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
  "Equipo deportivo",
] as const;

export const DEFAULT_CATEGORIES = CATALOG.slice(0, 8);

export type JudgementKind = "empty" | "letter" | "invalid" | "unique" | "shared";

export interface Judgement {
  kind: JudgementKind;
  points: number;
}

/** Lowercase, collapse spaces, strip accents — but keep ñ as its own letter. */
export function fold(input: string): string {
  const lower = input.trim().replace(/\s+/g, " ").toLowerCase();
  const marked = lower.replace(/ñ/g, "\u0001");
  const stripped = marked.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return stripped.replace(/\u0001/g, "ñ");
}

/** Comparison key: folded, edge punctuation removed, internal spaces kept. */
export function canon(input: string): string {
  const folded = fold(input);
  return folded.replace(/^[^a-zñ0-9]+/, "").replace(/[^a-zñ0-9]+$/, "");
}

export function startsWithLetter(answer: string, letter: string): boolean {
  const word = canon(answer);
  const initial = fold(letter);
  if (!word || !initial) return false;
  return word.startsWith(initial);
}

export function cleanName(raw: string): string {
  return raw
    .replace(/[\u0000-\u001f<>]/g, "")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 20);
}

export function cleanAnswer(raw: string): string {
  return raw
    .replace(/[\u0000-\u001f<>]/g, "")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 48);
}

export function cleanCategory(raw: string): string {
  return raw
    .replace(/[\u0000-\u001f<>]/g, "")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 22);
}

export function kindLabel(kind: JudgementKind): string {
  switch (kind) {
    case "empty":
      return "Vacía";
    case "letter":
      return "No empieza con la letra";
    case "invalid":
      return "No vale";
    case "unique":
      return "Única";
    case "shared":
      return "Repetida";
  }
}

export function judge(opts: {
  playerIds: string[];
  categories: string[];
  letter: string;
  answers: Record<string, Record<string, string>>;
  votes: VoteView[];
  overrides: OverrideView[];
  uniquePoints: number;
  sharedPoints: number;
}): Record<string, Record<string, Judgement>> {
  const result: Record<string, Record<string, Judgement>> = {};
  for (const pid of opts.playerIds) {
    result[pid] = {};
    for (const cat of opts.categories) {
      result[pid][cat] = { kind: "empty", points: 0 };
    }
  }

  for (const cat of opts.categories) {
    const pending: { playerId: string; key: string }[] = [];
    for (const pid of opts.playerIds) {
      const text = opts.answers[pid]?.[cat] ?? "";
      const key = canon(text);
      if (!key) {
        result[pid]![cat] = { kind: "empty", points: 0 };
        continue;
      }
      if (!startsWithLetter(text, opts.letter)) {
        result[pid]![cat] = { kind: "letter", points: 0 };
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
        result[pid]![cat] = { kind: "invalid", points: 0 };
        continue;
      }
      pending.push({ playerId: pid, key });
    }

    const groups = new Map<string, string[]>();
    for (const row of pending) {
      const list = groups.get(row.key) ?? [];
      list.push(row.playerId);
      groups.set(row.key, list);
    }
    for (const ids of groups.values()) {
      const shared = ids.length > 1;
      for (const id of ids) {
        result[id]![cat] = {
          kind: shared ? "shared" : "unique",
          points: shared ? opts.sharedPoints : opts.uniquePoints,
        };
      }
    }
  }

  return result;
}

export function awardsFromJudge(
  board: Record<string, Record<string, Judgement>>,
): AwardView[] {
  const rows: AwardView[] = [];
  for (const [playerId, cats] of Object.entries(board)) {
    for (const [category, cell] of Object.entries(cats)) {
      rows.push({ playerId, category, points: cell.points });
    }
  }
  return rows;
}

export interface Ranked {
  id: string;
  name: string;
  score: number;
  rank: number;
}

export function rankPlayers(players: { id: string; name: string; score: number }[]): Ranked[] {
  const sorted = [...players].sort(
    (a, b) => b.score - a.score || a.name.localeCompare(b.name, "es"),
  );
  let rank = 0;
  let prev = Number.POSITIVE_INFINITY;
  return sorted.map((player, index) => {
    if (player.score !== prev) rank = index + 1;
    prev = player.score;
    return { ...player, rank };
  });
}

export function pickLetter(
  used: string[],
  excluded: readonly string[] = [],
  random: () => number = Math.random,
): { letter: string; used: string[] } {
  const skip = new Set(cleanExcluded(excluded));
  const allowed = (letter: string) => !skip.has(letter);
  let pool = LETTERS.filter((letter) => !used.includes(letter) && allowed(letter));
  let base = used;
  if (pool.length === 0) {
    const last = used[used.length - 1];
    pool = LETTERS.filter((letter) => letter !== last && allowed(letter));
    base = [];
  }
  const index = Math.min(pool.length - 1, Math.floor(random() * pool.length));
  const letter = pool[index] ?? "A";
  return { letter, used: [...base, letter] };
}

export function sumAwards(awarded: AwardView[], playerId: string): number {
  return awarded.filter((row) => row.playerId === playerId).reduce((sum, row) => sum + row.points, 0);
}
