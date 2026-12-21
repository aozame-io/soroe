// Cold static build time, soroe vs the project's own Storybook, interleaved, ROUNDS each.
// Both sides use the project's config as is (docs/autodocs + docgen on, as each configures it).
// usage: WC_DIR=... ROUNDS=3 bun time-builds.ts [name ...]  -> results/latest/builds.tsv
import { appendFileSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { REPO, env } from '../lib/common';
import { DIRS, SB_BUILD, dirOf } from './projects';

const HERE = import.meta.dir;
const WORK = env('WORK', '/tmp/wc-oss-work');
const WC_DIR = env('WC_DIR', REPO); // default: this checkout
const ROUNDS = Number(env('ROUNDS', '3'));
const RES = env('RES', join(HERE, 'results/latest'));
mkdirSync(RES, { recursive: true });
const out = join(RES, 'builds.tsv');
if (!existsSync(out)) writeFileSync(out, 'project\ttool\tround\tseconds\n');
const TMP = '/tmp/wc-oss-time';

/** One timed build; a failed build is recorded as "fail". */
function time(name: string, tool: string, round: number, cmd: string[], cwd: string): void {
  const t = performance.now();
  const p = Bun.spawnSync(cmd, {
    cwd,
    env: { ...process.env, NODE_ENV: 'production' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  writeFileSync('/tmp/wc-oss-time.log', Buffer.concat([p.stdout, p.stderr]));
  const secs = p.exitCode === 0 ? ((performance.now() - t) / 1000).toFixed(2) : 'fail';
  const line = `${name}\t${tool}\t${String(round)}\t${secs}`;
  console.log(line);
  appendFileSync(out, `${line}\n`);
}

const args = process.argv.slice(2);
for (const name of args.length > 0 ? args : Object.keys(DIRS)) {
  const dir = join(WORK, dirOf(name));
  for (let r = 1; r <= ROUNDS; r++) {
    // cold: no caches on either side
    for (const p of [join(dir, 'node_modules/.cache'), join(dir, 'catalog-static'), TMP])
      rmSync(p, { recursive: true, force: true });
    time(name, 'wc', r, ['bun', join(WC_DIR, 'src/cli.ts'), 'build', '-o', join(TMP, 'wc')], dir);
    time(name, 'sb', r, [...(SB_BUILD[name] ?? []), '-o', join(TMP, 'sb')], dir);
  }
}
