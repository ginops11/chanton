import { z } from "zod";

export const playerId = z.string().regex(/^p_[a-z0-9]{12}$/);
export const roomCode = z.string().regex(/^[A-Z0-9]{4}$/);

export const settingsSchema = z.object({
  totalRounds: z.number().int().min(1).max(8),
  seconds: z.union([
    z.literal(0),
    z.literal(30),
    z.literal(45),
    z.literal(60),
    z.literal(90),
    z.literal(120),
  ]),
  endMode: z.enum(["stop", "timer", "either"]),
  categories: z.array(z.string().min(1).max(22)).min(1).max(12),
  uniquePoints: z.number().int().min(10).max(200),
  sharedPoints: z.number().int().min(0).max(200),
  excludedLetters: z.array(z.string().min(1).max(2)).max(27),
});

// Kept loose on purpose: an unknown or malformed avatar must not block joining.
// The engine keeps it only if it is one of the catalog ids.
const avatarChoice = z.string().max(40).optional().catch(undefined);

export const syncSchema = z.object({
  code: roomCode,
  playerId,
  name: z.string().max(24).optional(),
  avatar: avatarChoice,
});

export const createSchema = z.object({
  playerId,
  name: z.string().min(1).max(24),
  avatar: avatarChoice,
});

export const settingsInput = z.object({
  code: roomCode,
  playerId,
  settings: settingsSchema,
});

export const answersInput = z.object({
  code: roomCode,
  playerId,
  seq: z.number().int().positive().max(1_000_000),
  answers: z.record(z.string().max(24), z.string().max(48)),
});

export const stopSchema = z.object({ code: roomCode, playerId });

export const voteSchema = z.object({
  code: roomCode,
  playerId,
  category: z.string().min(1).max(22),
  targetId: playerId,
  vote: z.enum(["up", "down"]).nullable(),
});

export const overrideSchema = z.object({
  code: roomCode,
  playerId,
  category: z.string().min(1).max(22),
  targetId: playerId,
  status: z.enum(["valid", "invalid"]).nullable(),
});

export const hostSchema = z.object({ code: roomCode, playerId });
