// Final comparison with the same features on both sides (user request 2026-12-21): docgen on, autodocs,
// a11y, the same addons; Storybook's component manifests off (config.ts match). Builds are interleaved cold
// runs (build-ab.ts, VARIANTS wc / sb default / sb_match); dev start and HMR per dev.cjs (Storybook cold
// and with a warm Vite cache).
// usage: APPS=/tmp/audit/work3/fixtures/apps MANTINE=/tmp/wc-bench-work/fixtures/mantine OUT=<dir> bun final.ts
// Each fixture's node_modules/soroe must point at the soroe commit under test.
import { mkdirSync } from 'node:fs';
import { basename, join } from 'node:path';

import { env, needEnv, run } from '../lib/common';
import { writeConfig } from './config';
import { scaledCopy } from './scale';

const HERE = import.meta.dir;
const APPS = needEnv('APPS');
const MANTINE = needEnv('MANTINE');
const OUT = needEnv('OUT');
const RUNS = env('RUNS', '5');
mkdirSync(OUT, { recursive: true });
const big = join(APPS, 'react-x20');
await scaledCopy(join(APPS, 'react'), big);
for (const fx of [join(APPS, 'react'), big, MANTINE]) {
  writeConfig('match', fx);
  run(
    ['bun', join(HERE, 'build-ab.ts'), fx, RUNS, join(OUT, `${basename(fx)}.build.json`)],
    undefined,
    {
      VARIANTS: 'wc sb sb_match',
    },
  );
}
const match = { SB_CONFIG: '.storybook-match' };
for (const fx of [join(APPS, 'react'), MANTINE]) {
  const name = basename(fx);
  const dev = join(HERE, 'dev.cjs');
  run(['node', dev, fx, 'wc', '3', join(OUT, `${name}.dev-wc.json`)]);
  run(['node', dev, fx, 'sb', '3', join(OUT, `${name}.dev-sb-cold.json`)], undefined, match);
  // fill the Vite cache once
  Bun.spawnSync(['node', dev, fx, 'sb', '1', '/dev/null'], {
    env: { ...process.env, ...match, SB_WARM: '1' },
  });
  run(['node', dev, fx, 'sb', '3', join(OUT, `${name}.dev-sb-warm.json`)], undefined, {
    ...match,
    SB_WARM: '1',
  });
}
