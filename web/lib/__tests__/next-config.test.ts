import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";

import nextConfig from "../../next.config.mjs";

type ExternalCallback = (error?: Error | null, result?: string) => void;
type ExternalResolver = (
  context: { request?: string },
  callback: ExternalCallback,
) => void;

test("server webpack externalizes native packages and subpaths", async () => {
  const webpackConfig = nextConfig.webpack?.(
    { resolve: {}, externals: [] },
    { isServer: true } as Parameters<NonNullable<typeof nextConfig.webpack>>[1],
  ) as { externals: unknown[] };
  const resolver = webpackConfig.externals.at(-1) as ExternalResolver;

  for (const request of [
    "@gsd/native/directory-sync",
    "@gsd/native/file-identity",
    "koffi",
    "koffi/build/koffi/darwin_arm64/koffi.node",
  ]) {
    const result = await new Promise<string | undefined>((resolve, reject) => {
      resolver({ request }, (error, external) => {
        if (error) reject(error);
        else resolve(external);
      });
    });

    assert.equal(result, `commonjs ${request}`);
  }
});

test("Next.js accepts the web config when dev defaults to Turbopack", () => {
  const result = spawnSync(process.execPath, ["--input-type=module", "--eval", `
    import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";
    import { validateTurboNextConfig } from "next/dist/lib/turbopack-warning.js";
    await validateTurboNextConfig({ dir: process.cwd(), configPhase: PHASE_DEVELOPMENT_SERVER });
  `], {
    cwd: fileURLToPath(new URL("../../", import.meta.url)),
    env: { ...process.env, TURBOPACK: "auto" },
    encoding: "utf8",
    timeout: 15_000,
  });

  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
});
