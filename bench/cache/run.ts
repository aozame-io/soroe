import { appendFileSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Build time without / with a cache of the bundler plugins' output (prof.ts), interleaved.
// usage: [ROUNDS=3] bun run.ts name=<project dir> ...   -> $RES/cache.tsv
//   e.g. bun run.ts ark-vue=/tmp/wc-oss-work/ark/packages/vue mantine=/tmp/wc-bench-work/fixtures/mantine
import { $ } from 'bun';

import { REPO, env } from '../lib/common';

const HERE = import.meta.dir;
const WC_DIR = env('WC_DIR', REPO); // default: this checkout
const WORK = env('WORK', '/tmp/soroe-cache-bench');
const RES = env('RES', join(HERE, 'results/latest'));
const ROUNDS = Number(env('ROUNDS', '3'));
mkdirSync(WORK, { recursive: true });
mkdirSync(RES, { recursive: true });
const OUT = join(RES, 'cache.tsv');
if (!existsSync(OUT))
  writeFileSync(OUT, 'project\tmode\ttotal_ms\tpreview_bun_build_ms\tplugin_loads\n');

function row(line: string, show = true): void {
  if (show) console.log(line);
  appendFileSync(OUT, `${line}\n`);
}

function build(name: string, dir: string, mode: string, cacheDir: string, show = true): void {
  rmSync(join(dir, 'node_modules/.cache'), { recursive: true, force: true });
  rmSync(join(WORK, 'out'), { recursive: true, force: true });
  const p = Bun.spawnSync(
    ['bun', join(HERE, 'prof.ts'), WC_DIR, 'build', '-o', join(WORK, 'out')],
    {
      cwd: dir,
      env: { ...process.env, PCACHE: cacheDir, NODE_ENV: 'production' },
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );
  const log = p.stdout.toString() + p.stderr.toString();
  const lines = log.split('\n');
  let tot = /^PROF total (\d+) ms/mu.exec(log)?.[1] ?? '';
  const bb =
    lines
      .find((l) => l.includes('Bun.build static'))
      ?.trim()
      .split(/\s+/u)[1] ?? '';
  const loads = lines
    .filter((l) => /x\d+ {2}(?:hit|miss)$/u.test(l))
    .map((l) => {
      const f = l.trim().split(/\s+/u);
      return `${f[4] ?? ''}:${f[3] ?? ''}`;
    })
    .map((s) => `${s} `)
    .join('');
  if (!log.includes('built')) {
    console.error(lines.slice(-6).join('\n'));
    tot = 'fail';
  }
  row(`${name}\t${mode}\t${tot}\t${bb}\t${loads}`, show);
}

const kb = async (path: string): Promise<string> =>
  (await $`du -sk ${path}`.text()).split('\t')[0] ?? '';

for (const spec of process.argv.slice(2)) {
  const name = spec.slice(0, spec.indexOf('='));
  const dir = spec.slice(spec.indexOf('=') + 1);
  const pc = join(WORK, `cache-${name}`);
  rmSync(pc, { recursive: true, force: true });
  build(name, dir, 'populate', pc, false);
  for (let i = 0; i < ROUNDS; i++) {
    build(name, dir, 'nocache', '');
    build(name, dir, 'cached', pc);
  }
  // what a CI cache would have to save and restore
  const tgz = join(WORK, 'cache.tgz');
  const t = performance.now();
  await $`tar -C ${WORK} -czf ${tgz} ${`cache-${name}`}`;
  const t1 = performance.now();
  rmSync(join(WORK, 'x'), { recursive: true, force: true });
  mkdirSync(join(WORK, 'x'));
  await $`tar -C ${join(WORK, 'x')} -xzf ${tgz}`;
  const t2 = performance.now();
  const files = [...new Bun.Glob('**/*').scanSync({ cwd: pc, dot: true })].length;
  row(
    `${name}\tcache-size\t${await kb(pc)}KB files=${String(files)} tgz=${await kb(tgz)}KB pack=${((t1 - t) / 1000).toFixed(2)}s unpack=${((t2 - t1) / 1000).toFixed(2)}s`,
  );
}
