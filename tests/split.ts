/**
 * Soroe UI を別のリポジトリに分けたあとの形で、Soroe が動くか確かめる（`mise run test:split`）。
 *
 * 一時フォルダに、UI のパッケージが無い Soroe を作る。画面に使う UI は scripts/takenUi.ts が書き出した分だけを
 * `vendor/` に置き、その中で次を回す。
 * - 型検査
 * - examples/react のビルド。いまの Soroe のビルドと、ファイルの名前と大きさの合計を比べる（中身までは同じにならない。
 *   CSS Modules のクラス名と、小さい部品をどのファイルに入れるかが、ソースの置き場所で変わるため）
 * - 画面・アドオン・プレビュー・ビルドの試験
 *
 * **なぜ要るか。** `src/` が UI のフォルダを直接読んだり、受け取る一覧から 1 つ抜けたりしても、同じリポジトリに
 * いるあいだは動いてしまう。分ける日に初めて分かるのを防ぐ。
 *
 * アドオンが npm から使う `@soroe/ui`（`@soroe/ui/drag` など）は、npm に出したものの代わりに、元のフォルダへのリンクを置く。
 */
import { mkdir, mkdtemp, readdir, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

import { takeUi, takenImports } from '../scripts/takenUi';

const ROOT = resolve(import.meta.dir, '..');

/** Soroe のリポジトリに残るパッケージ。ほかは Soroe UI と一緒に出ていく */
const STAYS = /^(?:addon-.+|dev-config|eslint-plugin)$/u;
/** 受け取った UI を読む試験 */
const TESTS = ['addons', 'build', 'compat', 'manager', 'preview'];
/** ほかに写すファイル */
const ALSO = new Set(['bunfig.toml', 'tsconfig.json', 'site/firstLanguage.ts']);
/** npm から入れる UI。アドオンはここから読む */
const FROM_NPM = ['ui', 'icons'];

const pkg = (await Bun.file(join(ROOT, 'package.json')).json()) as {
  files: string[];
  imports: Record<string, string>;
  workspaces?: unknown;
};
const work = await mkdtemp(join(tmpdir(), 'soroe-split-'));
const copy = join(work, 'soroe');
/** 大きさの合計の、違ってよい割合。いまの差は 0.01% に満たない */
const SLACK = 0.001;
/** この処理を動かしている Bun。写しの中には mise.toml が無く、名前で起こすと別の版になる */
const BUN = process.execPath;

async function lines(command: Bun.$.ShellPromise): Promise<string[]> {
  const text = await command.cwd(ROOT).text();
  return text.split('\n').filter((line) => line !== '');
}

/** リポジトリのファイル（まだコミットしていないものも）のうち、分けたあとの Soroe にあるもの */
async function kept(): Promise<string[]> {
  const files = await lines(Bun.$`git ls-files --cached --others --exclude-standard`);
  return files.filter((file) => {
    const [top = '', name = '', rest] = file.split('/');
    if (top === 'packages') return STAYS.test(name);
    // 試験は、回すフォルダと、それが使う補助（tests/ の直下と fixtures）だけ
    if (top === 'tests') return rest === undefined || name === 'fixtures' || TESTS.includes(name);
    if (top === 'examples') return true;
    return ['bin', 'src', 'types'].includes(top) || ALSO.has(file);
  });
}

/**
 * node_modules は、`@soroe/*` のほかを写す（ファイルはハードリンクなので、すぐ終わる）。フォルダへのリンクにすると、
 * 中のパッケージが元のリポジトリの場所を名乗り、`@soroe/soroe` も元のほうを指して、分けていない形を試してしまう。
 */
async function linkModules(): Promise<void> {
  const from = join(ROOT, 'node_modules');
  const to = join(copy, 'node_modules');
  await mkdir(join(to, '@soroe'), { recursive: true });
  const all = await readdir(from);
  const names = all.filter((name) => !name.startsWith('.') && name !== '@soroe');
  // macOS の cp に -l は無い。代わりの -c は、APFS の複製を作る
  const how = process.platform === 'darwin' ? '-Rc' : '-al';
  await Bun.$`cp ${how} ${names} ${to}`.cwd(from);
  const packages = await readdir(join(copy, 'packages'));
  const stays = packages.map((name) => ({
    name,
    target: join(copy, 'packages', name),
  }));
  const npm = FROM_NPM.map((name) => ({ name, target: join(ROOT, 'packages', name) }));
  await Promise.all(
    [{ name: 'soroe', target: copy }, ...stays, ...npm].map(({ name, target }) =>
      symlink(target, join(to, '@soroe', name)),
    ),
  );
}

async function writeCopy(): Promise<void> {
  const files = await kept();
  await Promise.all(
    [...new Set(files.map((file) => dirname(join(copy, file))))].map((dir) =>
      mkdir(dir, { recursive: true }),
    ),
  );
  await Promise.all(
    files.map(async (file) => {
      const source = Bun.file(join(ROOT, file));
      // 消してまだコミットしていないファイルは、一覧にだけ残っている
      if (await source.exists()) await Bun.write(join(copy, file), source);
    }),
  );
  await Bun.$`cp -R ${join(ROOT, 'vendor')} ${join(copy, 'vendor')}`;
  const taken = await takeUi(copy, pkg.files);
  await Bun.write(
    join(copy, 'package.json'),
    JSON.stringify({ ...pkg, imports: takenImports(pkg.imports) }, null, 2),
  );
  // 型は、公開物になる所だけを見る（tests/ の直下には、UI のパッケージや scripts/ を読む補助もある）
  await Bun.write(
    join(copy, 'tsconfig.split.json'),
    JSON.stringify({
      extends: './tsconfig.json',
      include: ['bin', 'src', 'types', 'packages', ...TESTS.map((name) => `tests/${name}`)],
    }),
  );
  await linkModules();
  // `soroe test --changed` の試験が、git のリポジトリの中にいることを当てにしている
  await Bun.$`git init --quiet`.cwd(copy);
  console.log(
    `split: Soroe UI から ${String(taken.length)} ファイルを受け取った形を ${copy} に作った`,
  );
}

type Built = { names: string[]; bytes: number };

/** ビルドが書き出したファイルの名前（中身のハッシュを除く）と、大きさの合計 */
async function built(root: string): Promise<Built> {
  const out = join(work, root === ROOT ? 'now' : 'split');
  await Bun.$`${BUN} ${join(root, 'src/cli.ts')} build --cwd ${join(root, 'examples/react')} -o ${out}`.quiet();
  const files = await Array.fromAsync(new Bun.Glob('**/*').scan(out));
  return {
    names: files.map((file) => file.replace(/-[0-9a-z]{8}(?=\.)/u, '')).toSorted(),
    bytes: files.reduce((sum, file) => sum + Bun.file(join(out, file)).size, 0),
  };
}

async function sameBuild(): Promise<boolean> {
  const [now, split] = [await built(ROOT), await built(copy)];
  console.log(
    `split: examples/react のビルドは、いま ${String(now.names.length)} ファイル ${String(now.bytes)} バイト、` +
      `分けた形で ${String(split.names.length)} ファイル ${String(split.bytes)} バイト`,
  );
  const same =
    now.names.join('\n') === split.names.join('\n') &&
    Math.abs(now.bytes - split.bytes) < now.bytes * SLACK;
  if (!same) console.error('split: ビルドの中身が違う。UI のファイルが抜けたか、2 つ入った');
  return same;
}

async function run(name: string, command: string[]): Promise<boolean> {
  const code = await Bun.spawn(command, { cwd: copy, stdio: ['ignore', 'inherit', 'inherit'] })
    .exited;
  if (code !== 0) console.error(`split: ${name} が落ちた`);
  return code === 0;
}

try {
  await writeCopy();
  const results = [
    await sameBuild(),
    await run('型検査', [BUN, 'check', '--no-script', '-p', 'tsconfig.split.json']),
    await run('試験', [
      BUN,
      'test',
      '--parallel',
      '--timeout',
      '20000',
      ...TESTS.map((name) => `tests/${name}/`),
    ]),
  ];
  if (results.includes(false)) process.exitCode = 1;
  else console.log('split: 分けた形の Soroe は、型検査・ビルド・試験を通った');
} finally {
  if (process.env['KEEP'] === undefined) await rm(work, { recursive: true, force: true });
}
