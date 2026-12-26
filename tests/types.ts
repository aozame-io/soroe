/**
 * 公開するパッケージを入れたふつうのプロジェクトで、`tsc` が通るかを確かめる（`mise run test:types`）。
 *
 *   bun tests/types.ts [プロジェクト名 ...]   既定は tests/fixtures/typecheck の全部と all-declarations
 *
 * Soroe は TypeScript のソースのまま配る。exports がそのソースを指していたころは、使う側の `tsc` が Soroe の
 * ソースを「使う側の tsconfig」で検査し、`lib` が ES2022 のふつうの React のプロジェクトで、Soroe の中のエラーが
 * 35 件出ていた。いまは型の宣言（scripts/declarations.ts）を一緒に配る。ここで見るのは次の 2 つ。
 *   1. プロジェクトごとの tsconfig（フレームワークの雛形が書くもの）で、`tsc` のエラーが 0 件
 *      （TypeScript 7 と 6 の両方で）
 *   2. `tsc` が Soroe のパッケージから読んだファイルが、宣言（.d.ts）だけ。ソースを 1 つでも読んでいたら落とす。
 *      いまエラーが出ていなくても、使う側の設定しだいで出るため
 *
 * プロジェクトは tests/fixtures/typecheck/<名前>。package.json に書いた依存のうち、@soroe/* は公開するのと同じ形の
 * tarball を広げて置き、ほかはこのリポジトリの node_modules を指す。typescript はリポジトリの依存に無いので、
 * 試験だけの置き場所に npm から入れる（tests/repo/compilers.ts。ネットワークを使うのは最初の 1 回）。
 * 書いていないパッケージは置かないので、Vue を入れていない React のプロジェクト、という形もそのまま試せる。
 * all-declarations は、どのプロジェクトも読まない入口の分まで、宣言の全部を見る（下の everything）。
 * Vue の部品が、使う側の typescript でパッケージの型を読めるかも見る（tests/repo/vueTypes.ts）。
 */
import { cp, mkdir, mkdtemp, readdir, readFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

import { declarations } from '../scripts/declarations';
import { isRecord, TYPES_DIR } from '../scripts/publishManifest';
import { manifest, packages } from '../scripts/releasePackages';
import { packed } from './packed';
import { compilers, type Compiler } from './repo/compilers';
import { vueProblems } from './repo/vueTypes';

const root = resolve(import.meta.dir, '..');
// scripts/ の道具は、リポジトリの先頭からの相対パスで読む
process.chdir(root);

const FIXTURES = join(root, 'tests/fixtures/typecheck');
/** すべての宣言を見るプロジェクトの名前（tests/fixtures/typecheck には無い。下の everything が作る） */
const ALL = 'all-declarations';
const wanted = process.argv.slice(2);
const fixtures = await readdir(FIXTURES);
const projects = wanted.length > 0 ? wanted : [...fixtures.toSorted(), ALL];

/** package.json の dependencies と devDependencies の名前 */
async function dependencyNames(dir: string, dev: boolean): Promise<string[]> {
  const raw: unknown = JSON.parse(await readFile(join(dir, 'package.json'), 'utf8'));
  const pick = (key: string): string[] => {
    const value = isRecord(raw) ? raw[key] : undefined;
    return isRecord(value) ? Object.keys(value) : [];
  };
  return [...pick('dependencies'), ...(dev ? pick('devDependencies') : [])];
}

const typescripts = await compilers();
const work = await mkdtemp(join(tmpdir(), 'soroe-types-'));

// --- 公開する形の tarball ------------------------------------------------------------
const started = performance.now();
await declarations();
const dirs = await packages();
const tarballs = new Map<string, string>();
await Promise.all(
  dirs.map(async (dir) => {
    const { name } = await manifest(dir);
    tarballs.set(name, await packed(dir, work));
  }),
);
console.log(
  `packed: ${[...tarballs.keys()].join(' ')}（${String(Math.round(performance.now() - started))} ms）`,
);

// --- プロジェクトを作る ---------------------------------------------------------------
/** リポジトリにあるもの。typescript は無いので、入れた 6 を指す */
const sourceOf = (name: string): string =>
  (name === 'typescript' ? typescripts.find(({ label }) => label === 'tsc 6')?.dir : undefined) ??
  join(root, 'node_modules', name);

/** node_modules に 1 つ置く。@soroe/* は tarball を広げ（その依存も置く）、ほかはリポジトリのものを指す */
async function install(project: string, name: string, placed: Set<string>): Promise<void> {
  if (placed.has(name)) return;
  placed.add(name);
  const to = join(project, 'node_modules', name);
  await mkdir(dirname(to), { recursive: true });
  const tarball = tarballs.get(name);
  if (tarball === undefined) {
    const from = sourceOf(name);
    if (!(await Bun.file(join(from, 'package.json')).exists()))
      throw new Error(`${name} がこのリポジトリの node_modules に無い`);
    await symlink(from, to);
    return;
  }
  await mkdir(to);
  await Bun.$`tar -xzf ${tarball} -C ${to} --strip-components=1`;
  const own = await dependencyNames(to, false);
  await Promise.all(own.map((dependency) => install(project, dependency, placed)));
}

// 宣言のファイル。`Story.d.svelte.ts`（TypeScript ではないファイルの宣言）も入る
const DECLARATION = /\.d(?:\.[a-z]+)?\.ts$/u;

/** tsc が読んだファイルのうち、Soroe のパッケージのもの */
function ownFiles(listed: string, project: string): string[] {
  const prefix = `${join(project, 'node_modules', '@soroe')}/`;
  return listed
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith(prefix))
    .map((line) => line.slice(prefix.length));
}

/**
 * 宣言の全部を、ライブラリの検査つき（`skipLibCheck: false`）で見るプロジェクトを作る。
 * 上のプロジェクトが読むのは、それぞれの入口からたどれる 30 個ほど。残りの入口の宣言も、それだけで正しいかをここで見る。
 * 任意の peer（vue・svelte・react-router など）の型も要るので、リポジトリの node_modules を全部指す
 */
async function everything(project: string): Promise<void> {
  const own = [...tarballs.keys()];
  const installed = await readdir(join(root, 'node_modules'));
  const scoped = await Promise.all(
    installed
      .filter((name) => name.startsWith('@') && name !== '@soroe')
      .map(async (scope) => {
        const inside = await readdir(join(root, 'node_modules', scope));
        return inside.map((name) => `${scope}/${name}`);
      }),
  );
  const others = [...installed.filter((name) => !/^[@.]/u.test(name)), ...scoped.flat()];
  await Bun.write(
    join(project, 'package.json'),
    JSON.stringify({
      name: 'typecheck-all',
      private: true,
      devDependencies: Object.fromEntries([...own, ...others].map((name) => [name, '*'])),
    }),
  );
  await Bun.write(
    join(project, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        target: 'ESNext',
        lib: ['ESNext', 'DOM', 'DOM.Iterable'],
        module: 'preserve',
        moduleResolution: 'bundler',
        jsx: 'react-jsx',
        strict: true,
        noEmit: true,
        skipLibCheck: false,
        types: ['bun'],
      },
      include: [`node_modules/@soroe/*/${TYPES_DIR}/**/*.ts`],
    }),
  );
}

/** プロジェクト 1 つを確かめる。だめな所を返す（無ければ空） */
async function check(name: string): Promise<string[]> {
  const project = join(work, name);
  await (name === ALL
    ? everything(project)
    : cp(join(FIXTURES, name), project, { recursive: true }));
  const placed = new Set<string>();
  const wantedPackages = await dependencyNames(project, true);
  await Promise.all(wantedPackages.map((dependency) => install(project, dependency, placed)));
  const found = await Promise.all(
    typescripts.map((compiler) => checkWith(compiler, name, project)),
  );
  return found.flat();
}

/** 作ったプロジェクトを、1 つの tsc で確かめる */
async function checkWith(
  { label, dir }: Compiler,
  name: string,
  project: string,
): Promise<string[]> {
  // tsc の出力はファイルに受ける。パイプで受けると、tsc が書き終える前に終わったとき、一覧が途中で切れる
  // （CI で 526 個のうち 387 個で切れ、切れた行が「宣言ではないファイル」に見えた）
  const listed = join(project, `${label.replace(' ', '-')}-output.txt`);
  const tsc = Bun.spawn(
    [process.execPath, join(dir, 'bin/tsc'), '-p', project, '--listFiles', '--pretty', 'false'],
    { cwd: project, stdout: Bun.file(listed), stderr: 'pipe' },
  );
  const code = await tsc.exited;
  const out = await Bun.file(listed).text();
  const all = out.split('\n').filter((line) => /error TS\d+/u.test(line));
  // all-declarations は、ほかのパッケージの宣言も検査する。同じパッケージが 2 つの場所から見えて出るエラーが
  // 混ざる（node_modules を全部指しているため）ので、Soroe の宣言のエラーだけを数える
  const errors = name === ALL ? all.filter((line) => line.startsWith('node_modules/@soroe/')) : all;
  const problems = errors.map((line) => line.replace(`${project}/`, ''));
  if (code !== 0 && all.length === 0) problems.push(`tsc が ${String(code)} で終わった`);

  const own = ownFiles(out, project);
  const sources = own.filter((path) => !DECLARATION.test(path));
  problems.push(...sources.map((path) => `宣言ではなくソースを読んでいる: @soroe/${path}`));
  // 何も読んでいなければ、この試験は何も確かめていない
  if (own.length === 0) problems.push('Soroe の型の宣言を 1 つも読んでいない');
  console.log(
    `${problems.length === 0 ? 'ok  ' : 'FAIL'} ${name}・${label}（Soroe の宣言 ${String(own.length - sources.length)} 個）`,
  );
  return problems.map((problem) => `${name}（${label}）: ${problem}`);
}

/** Vue の部品が、この typescript でパッケージの型を読めるか */
async function checkVue(compiler: Compiler): Promise<string[]> {
  const problems = await vueProblems(compiler);
  const name = `defineProps（${compiler.label} の typescript）`;
  console.log(`${problems.length === 0 ? 'ok  ' : 'FAIL'} ${name}`);
  return problems.map((problem) => `${name}: ${problem}`);
}

const checked = await Promise.all([
  ...projects.map(check),
  ...(wanted.length === 0 || wanted.includes('vue') ? typescripts.map(checkVue) : []),
]);
const problems = checked.flat();
await rm(work, { recursive: true, force: true });
if (problems.length > 0) {
  console.error(`\n${problems.join('\n')}`);
  console.error(
    `\n使う側の tsc で ${String(problems.length)} 件。型の宣言の作り方は scripts/declarations.ts`,
  );
  process.exitCode = 1;
}
