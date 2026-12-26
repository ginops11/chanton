export type Phase = "lobby" | "playing" | "validating" | "results" | "final";
export type EndMode = "stop" | "timer" | "either";
export type Vote = "up" | "down";

export interface Settings {
  totalRounds: number;
  seconds: number;
  endMode: EndMode;
  categories: string[];
  uniquePoints: number;
  sharedPoints: number;
  excludedLetters: string[];
}

export interface PlayerView {
  id: string;
  name: string;
  color: number;
  /** Avatar id from the catalog; always a valid id (fallback for legacy players). */
  avatar: string;
  score: number;
  connected: boolean;
  isHost: boolean;
  filled: number;
}

export interface VoteView {
  category: string;
  targetId: string;
  voterId: string;
  vote: Vote;
}

export interface OverrideView {
  category: string;
  targetId: string;
  status: "valid" | "invalid";
}

export interface AwardView {
  playerId: string;
  category: string;
  points: number;
}

export interface Snapshot {
  code: string;
  phase: Phase;
  hostId: string;
  youId: string;
  revision: number;
  yourDraftSeq: number;
  round: number;
  settings: Settings;
  letter: string | null;
  usedLetters: string[];
  endsAt: number | null;
  serverNow: number;
  stoppedBy: string | null;
  players: PlayerView[];
  answers: Record<string, Record<string, string>>;
  votes: VoteView[];
  overrides: OverrideView[];
  awarded: AwardView[];
}

export type Result = { ok: true; snapshot: Snapshot } | { ok: false; error: string };

export type CreateResult = { ok: true; code: string } | { ok: false; error: string };

export const NEED_NAME = "need-name";
