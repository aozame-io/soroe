// One command: prepare everything at the pinned versions, measure, write results/RESULTS.md.
//   bun run.ts                 all fixtures (sample, sample-300, mantine)
//   bun run.ts mantine         only some fixtures
//   RUNS=7 DEV_RUNS=3 bun run.ts
// Needs: git, bun (BUN_VERSION in versions.ts), node >= 22, and Playwright's chromium
// (npm i -g playwright@<PLAYWRIGHT_VERSION> && npx playwright install chromium).
import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  BENCH,
  env,
  indexCounts,
  requireBun,
  requirePlaywright,
  run,
  writeJson,
} from './lib/common';
import { setup, writeEnv } from './lib/setup';

const WORK = (process.env['WORK'] = env('WORK', join(tmpdir(), 'wc-bench-work')));
const RUNS = env('RUNS', '5');
const DEV_RUNS = env('DEV_RUNS', '3');
const RESULTS = env('RESULTS', join(BENCH, 'results'));
const args = process.argv.slice(2);
const FIXTURES = args.length > 0 ? args : ['sample', 'sample-300', 'mantine'];

requireBun();
await requirePlaywright();

await setup();
mkdirSync(RESULTS, { recursive: true });
await writeEnv(join(RESULTS, 'env.json'));

for (const fx of FIXTURES) {
  const dir = join(WORK, 'fixtures', fx);
  console.log(`▶ measure: ${fx}`);
  run(['bun', join(BENCH, 'lib/bench-build.ts'), dir, RUNS, join(RESULTS, `${fx}.build.json`)]);
  const { stories, files } = await indexCounts(dir);
  writeJson(join(RESULTS, `${fx}.index.json`), { stories, files });
  run(['node', join(BENCH, 'lib/bench-load.cjs'), dir, join(RESULTS, `${fx}.load.json`)]);
  run([
    'node',
    join(BENCH, 'lib/bench-dev.cjs'),
    dir,
    'wc',
    DEV_RUNS,
    join(RESULTS, `${fx}.dev-wc.json`),
  ]);
  run([
    'node',
    join(BENCH, 'lib/bench-dev.cjs'),
    dir,
    'sb',
    DEV_RUNS,
    join(RESULTS, `${fx}.dev-sb.json`),
  ]);
  if (fx === 'mantine')
    run([
      'node',
      join(BENCH, 'lib/render-check.cjs'),
      dir,
      env('RENDER_STEP', '10'),
      join(RESULTS, 'mantine.render-check.json'),
    ]);
}
const excluded = join(WORK, 'fixtures/mantine/excluded.json');
if (existsSync(excluded)) cpSync(excluded, join(RESULTS, 'mantine.excluded.json'));
run(['bun', join(BENCH, 'lib/report.ts'), RESULTS, join(RESULTS, 'RESULTS.md')]);
