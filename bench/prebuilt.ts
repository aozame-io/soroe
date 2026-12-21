// Running on Bun: does shipping soroe as prebuilt JS (dist/*.js, transpiled per file)
// beat shipping the .ts sources? Same commit, two packages; only the file format differs.
//   WC_DIR=~/soroe bun prebuilt.ts         both parts
//   PARTS=ci bun prebuilt.ts               only install + --version + build in a user project (ci.ts)
//   PARTS=fixtures bun prebuilt.ts sample  only --help / index / build / dev on bench fixtures
// Output: results/PREBUILT.md (+ results/ci-ts, results/ci-js, results/*.prebuilt*.json)
import { cpSync, existsSync, mkdirSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { ci } from './ci';
import {
  BENCH,
  REPO,
  env,
  forceLink,
  linkSoroe,
  relabel,
  requireBun,
  requirePlaywright,
  run,
  words,
} from './lib/common';
import { setup } from './lib/setup';

const WC_DIR = env('WC_DIR', REPO); // default: this checkout
const WORK = env('WORK', join(tmpdir(), 'wc-bench-work'));
const RUNS = env('RUNS', '15');
const DEV_RUNS = env('DEV_RUNS', '3');
const PARTS = words(env('PARTS', 'ci fixtures'));
const RESULTS = env('RESULTS', join(BENCH, 'results'));
const args = process.argv.slice(2);
const FIXTURES = args.length > 0 ? args : ['sample', 'mantine'];
requireBun();
mkdirSync(RESULTS, { recursive: true });
mkdirSync(WORK, { recursive: true });
const JS = join(WORK, 'prebuilt/soroe-js');
run(['bun', join(BENCH, 'lib/prebuilt/make.ts'), WC_DIR, JS]);

if (PARTS.includes('ci')) {
  await ci({ WORK: join(WORK, 'ci-ts'), RESULTS: join(RESULTS, 'ci-ts'), LABEL: 'ts', WC_DIR });
  await ci({ WORK: join(WORK, 'ci-js'), RESULTS: join(RESULTS, 'ci-js'), LABEL: 'js', WC_DIR: JS });
}

if (PARTS.includes('fixtures')) {
  await requirePlaywright(false);
  process.env['WORK'] = WORK;
  // setup runs bun install in a soroe clone; its git hook installer calls mise on the clone's mise.toml
  process.env['MISE_TRUSTED_CONFIG_PATHS'] = WORK;
  await setup();
  for (const fx of FIXTURES) {
    const dir = join(WORK, 'fixtures', fx);
    for (const form of ['ts', 'js']) {
      // soroe copied into the fixture (no symlink), its dependencies shared by both forms
      const wc = join(dir, 'node_modules/soroe');
      rmSync(wc, { recursive: true, force: true });
      mkdirSync(wc, { recursive: true });
      if (form === 'ts')
        for (const p of ['src', 'bin', 'vendor', 'package.json'])
          if (existsSync(join(WC_DIR, p)))
            cpSync(join(WC_DIR, p), join(wc, p), { recursive: true });
      if (form === 'js') cpSync(JS, wc, { recursive: true });
      symlinkSync(join(WC_DIR, 'node_modules'), join(wc, 'node_modules'));
      // the project's soroe.config.ts imports @soroe/soroe: the same copy
      forceLink(wc, join(dir, 'node_modules/@soroe/soroe'));
      const entry = form === 'ts' ? 'src/cli.ts' : 'dist/cli.js';
      console.log(`▶ ${fx} (${form})`);
      run([
        'bun',
        join(BENCH, 'lib/prebuilt/bench-cli.ts'),
        dir,
        `node_modules/soroe/${entry}`,
        RUNS,
        join(RESULTS, `${fx}.prebuilt-${form}.json`),
      ]);
      const dev = Bun.spawnSync(
        [
          'node',
          join(BENCH, 'lib/bench-dev.cjs'),
          dir,
          'wc',
          DEV_RUNS,
          join(RESULTS, `${fx}.prebuilt-dev-${form}.json`),
        ],
        {
          env: { ...process.env, WC_CMD: JSON.stringify(['bun', `node_modules/soroe/${entry}`]) },
          stdio: ['inherit', 'pipe', 'inherit'],
        },
      );
      process.stdout.write(relabel(dev.stdout.toString(), form));
      if (dev.exitCode !== 0) throw new Error('dev failed');
    }
    linkSoroe(dir, join(WORK, 'soroe'));
  }
}
run([
  'bun',
  join(BENCH, 'lib/prebuilt/report.ts'),
  RESULTS,
  join(RESULTS, 'PREBUILT.md'),
  ...FIXTURES,
]);
