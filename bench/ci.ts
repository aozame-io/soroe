// What a user's CI pays for soroe: install (npm / pnpm / bun, cold and warm cache) + build + test.
//   bun ci.ts                       pack this checkout and measure (WC_REF=<commit>: that commit)
//   WC_DIR=~/soroe bun ci.ts        pack a local checkout instead (compare branches)
//   RUNS=5 PMS="npm bun" bun ci.ts
// Output: $RESULTS/ci.json + $RESULTS/CI.md (default results/ci-<label>/).
// Needs bun (BUN_VERSION), node >= 22, network to the npm registry, and Chrome for the test step
// (BUN_CHROME_PATH or auto-detected).
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  BENCH,
  env,
  label,
  packAddons,
  packSoroe,
  requireBun,
  run,
  soroeCheckout,
} from './lib/common';

/** Measures one soroe checkout; the env of the caller (WORK, RESULTS, LABEL, WC_DIR, RUNS, PMS) decides what. */
export async function ci(vars: Record<string, string> = {}): Promise<void> {
  const saved = { ...process.env };
  Object.assign(process.env, vars);
  try {
    const work = (process.env['WORK'] = env('WORK', join(tmpdir(), 'wc-bench-ci')));
    process.env['RUNS'] = env('RUNS', '3');
    process.env['PMS'] = env('PMS', 'npm pnpm bun');
    requireBun();
    mkdirSync(work, { recursive: true });
    const wcDir = await soroeCheckout(join(work, 'soroe'));
    const lbl = process.env['LABEL'] ?? (await label(wcDir));
    const results = env('RESULTS', join(BENCH, 'results', `ci-${lbl}`));
    mkdirSync(results, { recursive: true });
    const tarball = await packSoroe(wcDir, work);
    run(['bun', join(BENCH, 'lib/bench-ci.ts')], undefined, {
      TARBALL: tarball,
      ADDON_TARBALLS: JSON.stringify(await packAddons(wcDir, work)),
      WC_DIR: wcDir,
      LABEL: lbl,
      RESULTS: results,
    });
  } finally {
    for (const k of Object.keys(process.env)) if (!(k in saved)) delete process.env[k];
    Object.assign(process.env, saved);
  }
}

if (import.meta.main) await ci();
