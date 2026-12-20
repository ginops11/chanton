import { readdirSync } from "node:fs";
import { copyFile, readFile, readdir, stat, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";
import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { nitro } from "nitro/vite";
// @ts-expect-error JS plugin alongside the TS vite config
import { grokPwaPlugin } from "./scripts/grok-pwa-plugin.mjs";
// @ts-expect-error JS plugin alongside the TS vite config
import { appEnvPlugin } from "./scripts/app-env-plugin.mjs";
import { isMigrationFile } from "./scripts/migration-plan.mjs";

/** The files `src/lib/db.ts` globs — same directory, same non-recursive scope. */
function hasGlobbedMigrations(root: string): boolean {
  try {
    return readdirSync(join(root, "migrations")).some(isMigrationFile);
  } catch {
    return false;
  }
}

/**
 * Finish PGLite bootstrap during dev-server setup (before traffic). Vite awaits
 * async `configureServer` hooks. Production: `src/lib/db` kicks `ensureDbReady`
 * on import.
 *
 * Vite awaiting the hook puts this on time-to-first-render, so an app with no
 * migrations — no schema to apply — skips it entirely rather than paying for a
 * PGLite instance it never queries.
 */
function pgliteBootstrapPlugin(): Plugin {
  return {
    name: "app-builder:pglite-bootstrap",
    apply: "serve",
    async configureServer(server) {
      if (!hasGlobbedMigrations(server.config.root)) return;
      try {
        const mod = (await server.ssrLoadModule("/src/lib/db.ts")) as {
          ensureDbReady?: () => Promise<void>;
        };
        if (typeof mod.ensureDbReady === "function") {
          await mod.ensureDbReady();
        }
      } catch (err) {
        console.error("[app-builder] DB bootstrap failed:", err);
        throw err;
      }
    },
  };
}

/**
 * Live-preview OAuth popup — handled HERE so the agent never has to create a
 * `/auth/popup` route (and cannot break it by scaffolding a React page that
 * paints the full app shell in the popup).
 *
 * `signIn` (client.ts) opens `/auth/popup?providerId=…` in a top-level window.
 * This middleware runs before TanStack Start, calls `handleAuthPopupRequest`,
 * and returns the 302 / completion HTML. Deployed apps do not use the popup
 * (full-page OAuth redirect), so `apply: "serve"` is enough.
 */
function authPopupPlugin(): Plugin {
  return {
    name: "app-builder:auth-popup",
    apply: "serve",
    configureServer(server) {
      // Register immediately (not in a returned post-hook) so we run BEFORE
      // TanStack Start / the SPA HTML fallback. A model-authored
      // `src/routes/auth/popup.tsx` React page must never win this path.
      server.middlewares.use(async (req, res, next) => {
        try {
          const rawUrl = req.url ?? "";
          const pathOnly = rawUrl.split("?", 1)[0] ?? "";
          if (pathOnly !== "/auth/popup") {
            next();
            return;
          }
          if ((req.method ?? "GET").toUpperCase() !== "GET") {
            res.statusCode = 405;
            res.setHeader("content-type", "text/plain; charset=utf-8");
            res.end("Method Not Allowed");
            return;
          }

          const host = String(
            req.headers["x-forwarded-host"] ?? req.headers.host ?? "localhost:8080",
          );
          const proto = String(
            req.headers["x-forwarded-proto"] ??
              ((req.socket as { encrypted?: boolean } | undefined)?.encrypted ? "https" : "http"),
          );
          const requestHeaders = new Headers();
          for (const [key, value] of Object.entries(req.headers)) {
            if (value === undefined) continue;
            if (Array.isArray(value)) {
              for (const v of value) requestHeaders.append(key, v);
            } else {
              requestHeaders.set(key, value);
            }
          }
          // Ensure Host is the public preview host so Better Auth's dynamic
          // baseURL / redirect_uri match the popup origin.
          if (!requestHeaders.has("host")) requestHeaders.set("host", host);

          const request = new Request(`${proto}://${host}${rawUrl}`, {
            method: "GET",
            headers: requestHeaders,
          });

          const mod = (await server.ssrLoadModule("/src/lib/auth/popup.server.ts")) as {
            handleAuthPopupRequest: (req: Request) => Promise<Response>;
          };
          const response = await mod.handleAuthPopupRequest(request);

          res.statusCode = response.status;
          // Preserve multiple Set-Cookie headers (OAuth state + session).
          const setCookies =
            typeof response.headers.getSetCookie === "function"
              ? response.headers.getSetCookie()
              : [];
          response.headers.forEach((value, key) => {
            if (key.toLowerCase() === "set-cookie") return;
            res.setHeader(key, value);
          });
          for (const cookie of setCookies) {
            res.appendHeader("set-cookie", cookie);
          }
          const body = Buffer.from(await response.arrayBuffer());
          res.end(body);
        } catch (err) {
          console.error("[app-builder] /auth/popup handler failed:", err);
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader("content-type", "text/plain; charset=utf-8");
            res.end("auth popup failed");
          }
        }
      });
    },
  };
}

const PGLITE_ASSETS = ["pglite.data", "pglite.wasm", "initdb.wasm"] as const;

/**
 * Nitro bundles `@electric-sql/pglite` into `_libs/*.mjs` and rewrites
 * `import.meta.url`. On Vercel that file is `/var/task/_libs/electric-sql__pglite.mjs`,
 * and PGLite then opens `pglite.data`, `pglite.wasm`, and `initdb.wasm` beside it.
 * Those files are not JavaScript, so the bundler leaves them out of the function.
 * Match the bundle by that lookup, not by filename: a renamed chunk must still
 * receive the files or room creation fails with ENOENT.
 */
async function copyPgliteAssets(outputDir: string): Promise<void> {
  const require = createRequire(fileURLToPath(import.meta.url));
  const distDir = dirname(require.resolve("@electric-sql/pglite"));
  const bundles = await findPgliteBundles(outputDir);
  if (bundles.length === 0) {
    throw new Error("[pglite] production bundle not found; database files were not copied");
  }
  for (const bundle of bundles) {
    const dir = dirname(bundle);
    for (const file of PGLITE_ASSETS) {
      await copyFile(join(distDir, file), join(dir, file));
    }
    await capPgliteMemory(bundle);
    for (const file of PGLITE_ASSETS) {
      const target = join(dir, file);
      const info = await stat(target);
      if (info.size < 1024) {
        throw new Error(`[pglite] ${target} was not copied into the server function`);
      }
    }
  }
}

async function findPgliteBundles(outputDir: string): Promise<string[]> {
  const files = await findFiles(outputDir, (name) => name.endsWith(".mjs"));
  const bundles: string[] = [];
  for (const file of files) {
    const source = await readFile(file, "utf8");
    if (source.includes("./pglite.data") || source.includes('"pglite.data"')) {
      bundles.push(file);
    }
  }
  return bundles;
}

/**
 * PGLite asks for a 2 GiB WebAssembly memory cap. Node reserves that maximum,
 * and a Vercel function rejects it, so every room create throws before SQL.
 * 8192 pages is 512 MiB, still above PGLite's 128 MiB initial heap.
 */
async function capPgliteMemory(bundlePath: string): Promise<void> {
  const source = await readFile(bundlePath, "utf8");
  const needle = "maximum: 32768";
  const count = source.split(needle).length - 1;
  if (count !== 3) {
    throw new Error(`[pglite] expected 3 wasm memory caps, found ${count}`);
  }
  await writeFile(bundlePath, source.replaceAll(needle, "maximum: 8192"));
}

async function findFiles(dir: string, match: (name: string) => boolean): Promise<string[]> {
  const found: string[] = [];
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return found;
  }
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...(await findFiles(path, match)));
    else if (match(entry.name)) found.push(path);
  }
  return found;
}

// `0.0.0.0:8080` is the live-preview contract — don't change host/port.
// The dev server starts once `src/router.tsx` and `src/routes/` exist — see
// AGENTS.md § "First scaffold".
export default defineConfig(({ command, isPreview }) => ({
  server: {
    host: "0.0.0.0",
    port: 8080,
    strictPort: true,
  },
  preview: {
    host: "127.0.0.1",
    port: 8081,
    strictPort: true,
  },
  resolve: { tsconfigPaths: true },
  plugins: [
    pgliteBootstrapPlugin(),
    // Before tanstackStart so /auth/popup never falls through to the SPA.
    authPopupPlugin(),
    // Dev-only /__app-env, read by scripts/check-auth-invariant.mjs.
    appEnvPlugin(),
    // PWA head + ?install=1 tutorial page; runs before Start/Nitro.
    grokPwaPlugin(),
    tailwindcss(),
    tanstackStart(),
    ...(command === "build" || isPreview
      ? [
          nitro({
            preset: "vercel",
            // This machine's Node is newer than the production function.
            // Leave the runtime on the version the live deploy already uses.
            vercel: { functions: { runtime: "nodejs22.x" } },
            // Auto-registers server/middleware/* (the PWA install page +
            // manifest + head-tag middleware). Nitro v3 defaults serverDir to
            // false, so removing this silently unwires /?install=1 on deploys.
            serverDir: "./server",
            // A `hooks.compiled` here replaces the Vercel preset hook (defu
            // keeps the override function), so the Build Output config is never
            // written and Vercel keeps serving the previous deployment. A
            // module appends after that preset hook.
            modules: [
              {
                setup(nitro) {
                  nitro.hooks.hook("compiled", async () => {
                    await copyPgliteAssets(nitro.options.output.dir);
                  });
                },
              },
            ],
          }),
        ]
      : []),
    viteReact(),
  ],
}));
