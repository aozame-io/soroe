// Render + play comparison, every story, soroe vs Storybook static builds.
// usage: bun cmp-all.ts name:wcdir:sbdir ...   (env: PAR=3 parallel pages, PORT_BASE=6321, ONLY=<regex>)
// Needs playwright (this checkout's, or pre-installed in /opt/node-tools) and pixelmatch@5 + pngjs@7
// in $WORK/tools (setup.ts).
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { REPO, env } from '../lib/common';

const HERE = import.meta.dir;
const WORK = env('WORK', '/tmp/wc-oss-work');
const RES = env('RES', join(HERE, 'results/latest'));
// playwright: this checkout's, else the environment's pre-installed one
const NODE_PATH = [
  join(WORK, 'tools/node_modules'),
  join(REPO, 'node_modules'),
  '/opt/node-tools/node_modules',
].join(':');
mkdirSync(RES, { recursive: true });
for (const spec of process.argv.slice(2)) {
  const [name = '', wc = '', sb = ''] = spec.split(':');
  rmSync(join(RES, name), { recursive: true, force: true });
  const p = Bun.spawnSync(['node', join(HERE, 'compare.cjs'), wc, sb, join(RES, name)], {
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, NODE_PATH },
  });
  const log = p.stdout.toString() + p.stderr.toString();
  writeFileSync(join(RES, `${name}.log`), log);
  console.log(`${name}: ${log.split('\n').find((l) => l.startsWith('{')) ?? ''}`);
}
