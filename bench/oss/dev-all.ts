// Dev server of each project, soroe vs its own Storybook: start -> first story painted, then
// save-to-screen time of a component edit (HMR), with ../lib/bench-dev.cjs. The story and the edit
// are in dev/<name>.json. Storybook starts cold (its Vite cache removed), like soroe.
// usage: [RUNS=3] [SB_RUNS=1] [ONLY=wc|sb] bun dev-all.ts [name...]  -> results/latest/dev-<name>-<tool>.json
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

import { REPO, env, run } from '../lib/common';
import { DIRS, dirOf } from './projects';

const HERE = import.meta.dir;
const WORK = env('WORK', '/tmp/wc-oss-work');
const WC_DIR = env('WC_DIR', REPO); // default: this checkout
const RES = env('RES', join(HERE, 'results/latest'));
const ONLY = process.env['ONLY'] ?? '';
mkdirSync(RES, { recursive: true });
process.env['WC_CMD'] = JSON.stringify(['bun', join(WC_DIR, 'src/cli.ts')]);
const devBench = join(WC_DIR, 'bench/lib/bench-dev.cjs');

const args = process.argv.slice(2);
for (const name of args.length > 0 ? args : Object.keys(DIRS)) {
  const dir = join(WORK, dirOf(name));
  const bench = join(dir, 'bench.json');
  cpSync(join(HERE, 'dev', `${name}.json`), bench);
  try {
    if (ONLY !== 'sb')
      run(['node', devBench, dir, 'wc', env('RUNS', '3'), join(RES, `dev-${name}-wc.json`)]);
    if (ONLY !== 'wc')
      run(['node', devBench, dir, 'sb', env('SB_RUNS', '1'), join(RES, `dev-${name}-sb.json`)]);
  } finally {
    rmSync(bench, { force: true });
  }
}
