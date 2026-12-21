import { mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join, resolve } from 'node:path';

// soroe と軽量系の Storybook 代替（と Storybook）を、同じカタログで比べる。README.md を参照。
//
//   bun bench/lightweight/run.ts [tool...]      # 全部（tool を並べるとそれだけ）
//
// 環境変数
//   WORK=/tmp/soroe-lightweight   各ツールのプロジェクトを作る場所（リポジトリの外）
//   OUT=bench/lightweight/results/<label>   結果の置き場所
//   LABEL=<soroe の commit>        結果フォルダの名前
//   ROUNDS=5 RUNS=3               build の回数 / dev の起動回数
//   ONLY="build verify dev install"   やる計測だけを並べる
//   BUN_CHROME_PATH=<chrome>      Playwright の Chrome（Playwright が入れたものを使わないとき）
import { $ } from 'bun';

import { REPO, env, run, words, writeJson } from '../lib/common';

const here = import.meta.dir;
const tools = process.argv.slice(2);
const WORK = resolve(env('WORK', '/tmp/soroe-lightweight'));
const sha = (await $`git -C ${REPO} rev-parse --short HEAD`.text()).trim();
const LABEL = env('LABEL', sha);
const OUT = env('OUT', join(here, 'results', LABEL));
const ROUNDS = env('ROUNDS', '5');
const RUNS = env('RUNS', '3');
const ONLY = words(env('ONLY', 'build verify dev install'));

mkdirSync(WORK, { recursive: true });
mkdirSync(OUT, { recursive: true });

console.log(`== pack soroe (${LABEL})`);
for (const f of readdirSync(WORK)) if (/^soroe-.*\.tgz$/u.test(f)) rmSync(join(WORK, f));
await $`bun pm pack --quiet --destination ${WORK}`.cwd(REPO).quiet();
const packed = readdirSync(WORK).find((f) => /^soroe-.*\.tgz$/u.test(f));
if (packed === undefined) throw new Error('bun pm pack wrote no tarball');
renameSync(join(WORK, packed), join(WORK, 'soroe.tgz'));

console.log(`== set up the projects in ${WORK}`);
run(['bun', join(here, 'gen.ts'), WORK, ...tools]);

writeJson(join(OUT, 'meta.json'), {
  label: LABEL,
  soroe: sha,
  bun: Bun.version,
  node: (await $`node --version`.text()).trim(),
  cpus: String(availableParallelism()),
  date: new Date().toISOString().replace(/:\d+\.\d+Z$/u, 'Z'),
  rounds: ROUNDS,
  runs: RUNS,
});

for (const step of ONLY) {
  console.log(`== ${step}`);
  switch (step) {
    case 'build':
      run(['bun', join(here, 'build.ts'), WORK, ROUNDS, join(OUT, 'build.json'), ...tools]);
      break;
    // 描画チェックは build の出力を見るので、build の後に回す
    case 'verify':
      run(['bun', join(here, 'verify.ts'), WORK, join(OUT, 'verify.json'), ...tools]);
      break;
    case 'dev':
      run(['bun', join(here, 'dev.ts'), WORK, RUNS, join(OUT, 'dev.json'), ...tools]);
      break;
    case 'install':
      run(['bun', join(here, 'install.ts'), WORK, join(OUT, 'install.json'), ...tools]);
      break;
    default:
      console.error(`unknown step: ${step}`);
      process.exit(1);
  }
}

run(['bun', join(here, 'report.ts'), OUT]);
