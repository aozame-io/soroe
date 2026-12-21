// Audit re-run: interleaved cold builds (wc / sb / sb-lean / sb --test) for each framework at x1 and x20,
// then dev start with Storybook's Vite cache cold vs warm. Fixtures must already be set up by
// lib/setup-app.ts under $WORK (see AUDIT.md). usage: WORK=/tmp/audit/work2 bun run.ts [fw...]
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

import { env, needEnv, run, words } from '../lib/common';
import { writeConfig } from './config';
import { scaledCopy } from './scale';

const HERE = import.meta.dir;
const F = join(needEnv('WORK'), 'fixtures/apps');
const OUT = env('OUT', join(HERE, 'results'));
const RUNS = env('RUNS', '5');
const args = process.argv.slice(2);
const FWS = args.length > 0 ? args : ['react', 'preact', 'vue', 'svelte', 'lit', 'html'];
mkdirSync(OUT, { recursive: true });
for (const fw of FWS) {
  const big = `${fw}-x20`;
  await scaledCopy(join(F, fw), join(F, big));
  for (const d of [fw, big])
    for (const kind of ['lean', 'match'] as const) writeConfig(kind, join(F, d));
  run(['bun', join(HERE, 'build-ab.ts'), join(F, fw), RUNS, join(OUT, `${fw}.build-ab.json`)]);
  run(['bun', join(HERE, 'build-ab.ts'), join(F, big), RUNS, join(OUT, `${big}.build-ab.json`)]);
}
for (const fw of words(env('DEV_FWS', 'react vue'))) {
  const dev = join(HERE, 'dev.cjs');
  run(['node', dev, join(F, fw), 'wc', '3', join(OUT, `${fw}.dev-wc.json`)]);
  run(['node', dev, join(F, fw), 'sb', '3', join(OUT, `${fw}.dev-sb-cold.json`)]);
  Bun.spawnSync(['node', dev, join(F, fw), 'sb', '1', '/dev/null'], {
    env: { ...process.env, SB_WARM: '1' },
  }); // fill the Vite cache once
  run(['node', dev, join(F, fw), 'sb', '3', join(OUT, `${fw}.dev-sb-warm.json`)], undefined, {
    SB_WARM: '1',
  });
}
