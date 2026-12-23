// Do the real projects still build with soroe, with every story, within their time?
// The weekly run of .github/workflows/extended.yml: `test:budget` measures only examples/react, and
// what breaks on real setups (a Vite plugin that type-checks the project, an alias inside a code
// sample) does not show there.
//
// For each project of budget.json: ROUNDS cold builds (no caches), the fastest one is compared with
// `seconds`, the number of stories built with `stories`. The times are far above a normal build
// (about 4 times a 2-vCPU runner's): they catch a build that got several times slower, not a few percent.
// usage (after `SKIP_SB=1 bun setup.ts <repos>`): [ROUNDS=2] [OSS_PROJECTS="a b"] bun budget.ts [name ...]
import { rmSync } from 'node:fs';
import { join } from 'node:path';

import { REPO, env } from '../lib/common';
import budget from './budget.json';
import { dirOf } from './projects';

const WORK = env('WORK', '/tmp/wc-oss-work');
const WC_DIR = env('WC_DIR', REPO);
const ROUNDS = Number(env('ROUNDS', '2'));
const OUT = '/tmp/wc-oss-budget';

type Budget = { stories: number; seconds: number };
const isName = (name: string): name is keyof typeof budget => name in budget;

/** One cold build: its seconds and the stories it built, or the end of its output when it failed. */
function build(dir: string): { seconds: number; stories: number } | string {
  for (const path of [join(dir, 'node_modules/.cache'), OUT])
    rmSync(path, { recursive: true, force: true });
  const start = performance.now();
  const proc = Bun.spawnSync(['bun', join(WC_DIR, 'src/cli.ts'), 'build', '-o', OUT], {
    cwd: dir,
    env: { ...process.env, NODE_ENV: 'production', SOROE_COMPILE_CACHE: 'off' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const seconds = (performance.now() - start) / 1000;
  const text = `${proc.stdout.toString()}${proc.stderr.toString()}`;
  if (proc.exitCode !== 0) return text.slice(-3000);
  return { seconds, stories: Number(/built (\d+) stories/u.exec(text)?.[1] ?? '0') };
}

function check(name: string, { stories, seconds }: Budget): string[] {
  const dir = join(WORK, dirOf(name));
  const times: number[] = [];
  for (let round = 0; round < ROUNDS; round += 1) {
    const result = build(dir);
    if (typeof result === 'string') return [`${name}: the build failed\n${result}`];
    if (result.stories < stories)
      return [`${name}: built ${String(result.stories)} stories, expected ${String(stories)}`];
    times.push(result.seconds);
  }
  const best = Math.min(...times);
  console.log(
    `${name}\t${best.toFixed(2)} s (limit ${String(seconds)} s)\t${String(stories)} stories`,
  );
  return best > seconds
    ? [`${name}: the build took ${best.toFixed(2)} s, over its limit of ${String(seconds)} s`]
    : [];
}

// The names: arguments, else OSS_PROJECTS (separated by spaces), else every project of budget.json
const args = [...process.argv.slice(2), ...env('OSS_PROJECTS', '').split(' ')].filter(Boolean);
const names = args.length > 0 ? args : Object.keys(budget);
const problems = names.flatMap((name) => {
  if (!isName(name)) throw new Error(`no budget for "${name}" in budget.json`);
  return check(name, budget[name]);
});
if (problems.length > 0) {
  console.error(`\n${problems.join('\n\n')}`);
  process.exit(1);
}
