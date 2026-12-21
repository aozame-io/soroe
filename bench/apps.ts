import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Real-world app catalogs in every framework soroe renders, checked and timed against Storybook.
//   bun apps.ts                         all frameworks (react preact vue svelte lit html hono)
//   bun apps.ts vue svelte              some of them
//   WC_DIR=~/soroe bun apps.ts          measure a local checkout instead of WC_REF
//   SCALE=20 RUNS=5 DEV_RUNS=3 bun apps.ts
//   ONLY=dev bun apps.ts                only some steps (build verify load dev install), into the same results
// Each framework has the same "shop admin" catalog (fixtures/apps/<fw>: 10 components, 45 stories,
// play functions, msw, decorators) and a big copy of it (<fw>-x$SCALE: the components $SCALE more times).
// Output: $RESULTS/*.json + $RESULTS/APPS.md (default results/apps-<label>/).
import { $ } from 'bun';

import {
  BENCH,
  env,
  indexCounts,
  label,
  machine,
  packSoroe,
  requireBun,
  requirePlaywright,
  run,
  soroeCheckout,
  words,
  writeJson,
} from './lib/common';
import { setupApp } from './lib/setup-app';

const WORK = (process.env['WORK'] = env('WORK', join(tmpdir(), 'wc-bench-work')));
const RUNS = env('RUNS', '5');
const DEV_RUNS = env('DEV_RUNS', '3');
const SCALE = env('SCALE', '20');
const ONLY = words(env('ONLY', 'build verify load dev install'));
const step = (s: string): boolean => ONLY.includes(s);
const args = process.argv.slice(2);
const FWS = args.length > 0 ? args : ['react', 'preact', 'vue', 'svelte', 'lit', 'html', 'hono'];

requireBun();
await requirePlaywright();
const apps = join(WORK, 'fixtures/apps');
mkdirSync(apps, { recursive: true });

// soroe under test -> $WORK/soroe (the fixtures link node_modules/soroe to it)
const wc = await soroeCheckout(join(WORK, 'soroe'));
await $`bun install --frozen-lockfile`.cwd(wc).quiet();
const LABEL = env('LABEL', await label(wc));
const RESULTS = env('RESULTS', join(BENCH, 'results', `apps-${LABEL}`));
mkdirSync(RESULTS, { recursive: true });
const { memGB: _mem, ...info } = await machine();
writeJson(join(RESULTS, 'env.json'), { ...info, wc: LABEL });
const TARBALL = await packSoroe(wc, WORK);

for (const fw of FWS) {
  const tools = fw === 'hono' ? ['wc'] : ['wc', 'sb']; // Storybook has no hono/jsx renderer
  process.env['TOOLS'] = tools.join(' ');
  console.log(`▶ ${fw} (tools: ${tools.join(' ')})`);
  await setupApp(WORK, fw);
  const big = `${fw}-x${SCALE}`;
  const bigDir = join(apps, big);
  rmSync(bigDir, { recursive: true, force: true });
  await $`cp -al ${join(apps, fw)} ${bigDir}`;
  for (const p of [
    'src',
    'node_modules/.cache',
    'node_modules/.vite',
    'catalog-static',
    'sb-static',
  ])
    rmSync(join(bigDir, p), { recursive: true, force: true });
  cpSync(join(apps, fw, 'src'), join(bigDir, 'src'), { recursive: true });
  run(['bun', join(BENCH, 'lib/scale-apps.ts'), bigDir, SCALE]);
  for (const fx of [fw, big]) {
    const dir = join(apps, fx);
    console.log(`  · ${fx}`);
    if (step('build'))
      run(['bun', join(BENCH, 'lib/bench-build.ts'), dir, RUNS, join(RESULTS, `${fx}.build.json`)]);
    if (
      (step('build') || step('load') || step('verify')) &&
      !existsSync(join(dir, 'catalog-static/index.json'))
    )
      run(['bun', join(BENCH, 'lib/bench-build.ts'), dir, '1', '/dev/null']);
    if (step('build')) writeJson(join(RESULTS, `${fx}.index.json`), await indexCounts(dir));
    if (step('verify') && fx === fw)
      run([
        'node',
        join(BENCH, 'lib/verify.cjs'),
        dir,
        join(RESULTS, `${fx}.verify.json`),
        ...tools,
      ]);
    if (step('load'))
      run(['node', join(BENCH, 'lib/bench-load.cjs'), dir, join(RESULTS, `${fx}.load.json`)]);
    if (step('dev'))
      for (const t of tools)
        run([
          'node',
          join(BENCH, 'lib/bench-dev.cjs'),
          dir,
          t,
          DEV_RUNS,
          join(RESULTS, `${fx}.dev-${t}.json`),
        ]);
  }
  if (step('install'))
    run([
      'bun',
      join(BENCH, 'lib/bench-install.ts'),
      join(apps, fw),
      TARBALL,
      join(RESULTS, `${fw}.install.json`),
    ]);
}
run(['bun', join(BENCH, 'lib/apps-report.ts'), RESULTS, join(RESULTS, 'APPS.md'), SCALE]);
