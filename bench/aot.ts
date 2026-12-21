// Does Bun's ahead-of-time compilation make the soroe CLI faster?
//   bun aot.ts              sample + mantine
//   bun aot.ts mantine      only some fixtures
//   RUNS=30 DEV_RUNS=5 bun aot.ts
// Builds the CLI as: plain source, bundled JS, bun build --compile (+ --bytecode), bun compile (--aot, + --trim)
// and times --help / index / build / dev (start -> first story, HMR) with each. Writes results/AOT.md.
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { BENCH, env, relabel, requireBun, requirePlaywright, run } from './lib/common';
import { setup, writeEnv } from './lib/setup';

const WORK = (process.env['WORK'] = env('WORK', join(tmpdir(), 'wc-bench-work')));
const RUNS = env('RUNS', '15');
const DEV_RUNS = env('DEV_RUNS', '3');
const RESULTS = env('RESULTS', join(BENCH, 'results'));
const args = process.argv.slice(2);
const FIXTURES = args.length > 0 ? args : ['sample', 'mantine'];
requireBun();
await requirePlaywright(false);

await setup();
mkdirSync(RESULTS, { recursive: true });
await writeEnv(join(RESULTS, 'aot-env.json'));
for (const fx of FIXTURES) {
  const dir = join(WORK, 'fixtures', fx);
  const vd = join(WORK, 'aot', fx);
  console.log(`▶ aot variants: ${fx}`);
  const variants = Bun.spawnSync(
    ['bun', join(BENCH, 'lib/aot/variants.ts'), join(dir, 'node_modules/soroe'), vd],
    {
      stdio: ['inherit', 'pipe', 'inherit'],
    },
  );
  process.stdout.write(variants.stdout);
  writeFileSync(join(RESULTS, `${fx}.aot-variants.txt`), variants.stdout);
  if (variants.exitCode !== 0) throw new Error('aot variants failed');
  console.log(`▶ aot measure: ${fx}`);
  run(['bun', join(BENCH, 'lib/aot/bench-aot.ts'), dir, vd, RUNS, join(RESULTS, `${fx}.aot.json`)]);
  for (const form of [
    'src',
    'npm-shim',
    'bundle',
    'compile',
    'compile-bytecode',
    'aot',
    'aot-trim',
  ]) {
    const cmd =
      form === 'src'
        ? ['bun', 'node_modules/soroe/src/cli.ts']
        : form === 'npm-shim'
          ? ['node', 'node_modules/soroe/bin/cli.js']
          : form === 'bundle'
            ? ['bun', join(vd, 'bundle/cli.js')]
            : [join(vd, form, 'soroe')];
    const out = join(RESULTS, `${fx}.aot-dev-${form}.json`);
    const dev = Bun.spawnSync(
      ['node', join(BENCH, 'lib/bench-dev.cjs'), dir, 'wc', DEV_RUNS, out],
      {
        env: { ...process.env, WC_CMD: JSON.stringify(cmd) },
        stdio: ['inherit', 'pipe', 'inherit'],
      },
    );
    process.stdout.write(relabel(dev.stdout.toString(), form));
    if (dev.exitCode !== 0) writeFileSync(out, '{"error":"dev failed"}\n');
  }
}
run(['bun', join(BENCH, 'lib/aot/report.ts'), RESULTS, join(RESULTS, 'AOT.md'), ...FIXTURES]);
