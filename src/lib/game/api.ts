import { createServerFn } from "@tanstack/react-start";
import type { CreateResult, Result } from "./types";
import {
  answersInput,
  createSchema,
  hostSchema,
  overrideSchema,
  settingsInput,
  stopSchema,
  syncSchema,
  voteSchema,
} from "./schema";

function roomError(error: unknown): string {
  const name = error instanceof Error ? error.name : typeof error;
  const message = error instanceof Error ? error.message : String(error);
  const safe = `${name}: ${message}`
    .replace(/postgres(?:ql)?:\/\/\S+/gi, "[db]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);
  return `La sala no respondió. ${safe}`;
}

async function run<T>(fn: () => Promise<T>): Promise<T | Result> {
  try {
    return await fn();
  } catch (error) {
    console.error("[chanton]", error);
    return { ok: false, error: roomError(error) };
  }
}

export const createRoom = createServerFn({ method: "POST" })
  .validator((data: unknown) => data)
  .handler(async ({ data }): Promise<CreateResult> => {
    const parsed = createSchema.safeParse(data);
    if (!parsed.success) return { ok: false, error: "Escribe tu nombre para crear la sala." };
    const result = await run(async () => {
      const { createRoom: create } = await import("./engine.server.ts");
      return create(parsed.data);
    });
    return result as CreateResult;
  });

export const syncRoom = createServerFn({ method: "POST" })
  .validator((data: unknown) => data)
  .handler(async ({ data }): Promise<Result> => {
    const parsed = syncSchema.safeParse(data);
    if (!parsed.success) return { ok: false, error: "Esa sala no es válida." };
    const result = await run(async () => {
      const { syncRoom: sync } = await import("./engine.server.ts");
      return sync(parsed.data);
    });
    return result as Result;
  });

export const saveSettings = createServerFn({ method: "POST" })
  .validator((data: unknown) => data)
  .handler(async ({ data }): Promise<Result> => {
    const parsed = settingsInput.safeParse(data);
    if (!parsed.success) return { ok: false, error: "Esas reglas no se pueden guardar." };
    const result = await run(async () => {
      const { saveSettings: save } = await import("./engine.server.ts");
      return save(parsed.data);
    });
    return result as Result;
  });

export const saveAnswers = createServerFn({ method: "POST" })
  .validator((data: unknown) => data)
  .handler(async ({ data }): Promise<Result> => {
    const parsed = answersInput.safeParse(data);
    if (!parsed.success) return { ok: false, error: "No pude guardar esa respuesta." };
    const result = await run(async () => {
      const { saveAnswers: save } = await import("./engine.server.ts");
      return save(parsed.data);
    });
    return result as Result;
  });

export const stopRound = createServerFn({ method: "POST" })
  .validator((data: unknown) => data)
  .handler(async ({ data }): Promise<Result> => {
    const parsed = stopSchema.safeParse(data);
    if (!parsed.success) return { ok: false, error: "No pude parar la ronda." };
    const result = await run(async () => {
      const { stopRound: stop } = await import("./engine.server.ts");
      return stop(parsed.data);
    });
    return result as Result;
  });

export const castVote = createServerFn({ method: "POST" })
  .validator((data: unknown) => data)
  .handler(async ({ data }): Promise<Result> => {
    const parsed = voteSchema.safeParse(data);
    if (!parsed.success) return { ok: false, error: "Ese voto no es válido." };
    const result = await run(async () => {
      const { castVote: vote } = await import("./engine.server.ts");
      return vote(parsed.data);
    });
    return result as Result;
  });

export const setOverride = createServerFn({ method: "POST" })
  .validator((data: unknown) => data)
  .handler(async ({ data }): Promise<Result> => {
    const parsed = overrideSchema.safeParse(data);
    if (!parsed.success) return { ok: false, error: "No pude guardar la decisión." };
    const result = await run(async () => {
      const { setOverride: set } = await import("./engine.server.ts");
      return set(parsed.data);
    });
    return result as Result;
  });

export const closeRound = createServerFn({ method: "POST" })
  .validator((data: unknown) => data)
  .handler(async ({ data }): Promise<Result> => {
    const parsed = hostSchema.safeParse(data);
    if (!parsed.success) return { ok: false, error: "No pude cerrar la ronda." };
    const result = await run(async () => {
      const { closeRound: close } = await import("./engine.server.ts");
      return close(parsed.data);
    });
    return result as Result;
  });

export const startGame = createServerFn({ method: "POST" })
  .validator((data: unknown) => data)
  .handler(async ({ data }): Promise<Result> => {
    const parsed = hostSchema.safeParse(data);
    if (!parsed.success) return { ok: false, error: "No pude empezar." };
    const result = await run(async () => {
      const { startGame: start } = await import("./engine.server.ts");
      return start(parsed.data);
    });
    return result as Result;
  });

export const nextRound = createServerFn({ method: "POST" })
  .validator((data: unknown) => data)
  .handler(async ({ data }): Promise<Result> => {
    const parsed = hostSchema.safeParse(data);
    if (!parsed.success) return { ok: false, error: "No pude pasar de ronda." };
    const result = await run(async () => {
      const { nextRound: next } = await import("./engine.server.ts");
      return next(parsed.data);
    });
    return result as Result;
  });

export const replayGame = createServerFn({ method: "POST" })
  .validator((data: unknown) => data)
  .handler(async ({ data }): Promise<Result> => {
    const parsed = hostSchema.safeParse(data);
    if (!parsed.success) return { ok: false, error: "No pude reiniciar." };
    const result = await run(async () => {
      const { replayGame: replay } = await import("./engine.server.ts");
      return replay(parsed.data);
    });
    return result as Result;
  });
