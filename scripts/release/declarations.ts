/**
 * 型の宣言（.d.ts）を作る（`mise run declarations`）。公開するパッケージに入れて、使う側の型検査に読ませる。
 *
 *   bun scripts/release/declarations.ts   本体と packages/* の `dts/` を作り直す
 *
 * **なぜ要るか。** Soroe は TypeScript のソースのまま配り、Bun がそれをそのまま動かす。動かすのはそれでよいが、
 * 型検査は別で、package.json の exports が `.ts` を指していると、使う側の `tsc` がそのソースを「使う側の tsconfig」で
 * 検査する（`skipLibCheck` が飛ばすのは `.d.ts` だけ）。`lib` が古い・`@types/bun` を入れていない、といったふつうの
 * 設定で、Soroe の中のエラーが使う側に出ていた。`.d.ts` なら、使う側の設定に関わらず型だけが渡る。
 *
 * **どう入れるか。** 動かすファイルは変えない。公開する package.json の exports に `types` を足すだけ
 * （`"./react": "./src/story/renderers/react.tsx"` → `{ "types": "./dts/src/story/renderers/react.d.ts", "default": 元のまま }`）。
 * リポジトリの package.json は `.ts` を指したままにする。書き換えるのは公開のとき（scripts/release/publishManifest.ts）。
 *
 * `.d.ts` は入口ごとに 1 つに束ねず、ソースと同じ並びのまま `dts/` に置く。入口は 80 以上あり、束ねると同じ型
 * （`Meta` など）が入口の数だけ別の型として写されるうえ、使う側が読まない入口の分まで読むことになる。
 *
 * 書き出したあと、入口の型からたどれない宣言を消し（Bun は実装が使うだけのファイルの分も書き出す。
 * 約 500 個のうち使う側が読むのは約 200 個）、宣言がソースを読んでいないかを確かめる（scripts/release/declarationImports.ts）。
 */
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { prune, readsBun, unclosed } from './declarationImports';
import { entries, TYPES_DIR } from './publishManifest';
import { manifest, packages } from './releasePackages';

// node_modules の下に置く。tsconfig の `types`（bun）を、ここから上にたどって見つけさせるため
const WORK = 'node_modules/.cache/soroe-declarations';

/** 宣言を作るパッケージ。ソースを exports に持つもの（JS の ESLint プラグインは違う） */
export async function declared(): Promise<string[]> {
  const dirs = await packages();
  const found = await Promise.all(
    dirs.map(async (dir) => {
      const { raw } = await manifest(dir);
      return entries(raw).length > 0 ? dir : undefined;
    }),
  );
  return found.filter((dir) => dir !== undefined);
}

/** 全部のパッケージの入口から、宣言を 1 回の `bun build --dts` で WORK/out に書く（リポジトリと同じ並び） */
async function emit(dirs: readonly string[]): Promise<string> {
  const out = resolve(WORK, 'out');
  await rm(WORK, { recursive: true, force: true });
  await mkdir(WORK, { recursive: true });
  const manifests = await Promise.all(dirs.map(manifest));
  const files = dirs.flatMap((dir, i) =>
    entries(manifests[i]?.raw ?? {}).map((entry) => resolve(dir, entry)),
  );
  const config = resolve(WORK, 'tsconfig.json');
  // 入口を全部読むだけのファイル。入口をそのまま渡すと、実装が bin/ の JS にある宣言（`declare function gotoStory`）を、
  // Bun が「束ねた JS に無い」と見て、型としてしか使えない形で書く
  const all = resolve(WORK, 'all.ts');
  await Promise.all([
    writeFile(
      config,
      JSON.stringify({
        extends: resolve('tsconfig.json'),
        // bin/ の JS は入口ではない
        compilerOptions: { allowJs: false, checkJs: false },
        // `*.css`・`*.vue` などの import に型を付ける宣言
        include: [resolve('types')],
      }),
    ),
    writeFile(
      all,
      files
        .map((file) => JSON.stringify(file.replace(/\.tsx?$/u, '')))
        .map((file, i) => `export * as e${String(i)} from ${file};\n`)
        .join(''),
    ),
  ]);
  await Bun.build({
    entrypoints: [all],
    root: resolve('.'),
    outdir: out,
    target: 'bun',
    packages: 'external',
    dts: true,
    // 使うのは .d.ts だけ。これがあると、実験中の .aot.ts を書かない
    minify: { identifiers: true },
    tsconfig: config,
  });
  // 宣言だけを残す（入口の JS と、それが読む素材もここに書かれる。vendor/ は下の tidy）
  const written = await Array.fromAsync(new Bun.Glob('**/*').scan({ cwd: out, dot: true }));
  await Promise.all(
    written
      .filter((path) => !path.endsWith('.d.ts') || /^(?:node_modules|vendor)\//u.test(path))
      .map((path) => rm(join(out, path))),
  );
  return out;
}

/**
 * 書き出した宣言を整える。
 * - 同梱するライブラリの宣言を、相対パス（`../../vendor/testing.js`）ではなく別名（`#vendor/testing.js`）で読ませる。
 *   Bun は別名を引いた先で書き、宣言も写す。そのままだと、同じ 220 KB の宣言を dts/ にもう 1 つ配ることになる
 * - Bun が最後の行に足すことのある、書き出し元の知らせを消す（パスが WORK からのもので、使う側には意味が無い）
 */
async function tidy(file: string): Promise<void> {
  const text = await readFile(file, 'utf8');
  const next = text
    .replaceAll(/(?<=['"])(?:\.\.\/)+vendor\//gu, '#vendor/')
    .replace(/^\/\/ Written by bun build for .*\n?/mu, '');
  if (next !== text) await writeFile(file, next);
}

/** 書き出したものを、パッケージごとの `dts/` に分ける。本体は、ほかのパッケージの分を除いた全部 */
async function distribute(out: string, dirs: readonly string[]): Promise<void> {
  const others = new Set(dirs.filter((dir) => dir !== '.').map((dir) => resolve(out, dir)));
  await Promise.all(
    dirs.map(async (dir) => {
      const to = join(dir, TYPES_DIR);
      await rm(to, { recursive: true, force: true });
      await cp(resolve(out, dir), to, {
        recursive: true,
        filter: (from) => dir !== '.' || !others.has(from),
      });
      const files = await Array.fromAsync(new Bun.Glob('**/*.ts').scan({ cwd: to }));
      await Promise.all(files.map((path) => tidy(join(to, path))));
    }),
  );
}

/** 全部のパッケージの `dts/` を作り直す。作ったパッケージのフォルダを返す */
export async function declarations(): Promise<string[]> {
  const dirs = await declared();
  const out = await emit(dirs);
  await distribute(out, dirs);
  await rm(WORK, { recursive: true, force: true });
  // 入口からたどれないものは配らない（消したあとで、残りが閉じているかを確かめる）
  await Promise.all(dirs.map(prune));
  const found = await Promise.all([...dirs.map(unclosed), ...dirs.map(readsBun)]);
  const bad = found.flat();
  if (bad.length > 0)
    throw new Error(`型の宣言が、使う側では読めないものを読んでいる:\n${bad.join('\n')}`);
  return dirs;
}

if (import.meta.main) {
  const started = performance.now();
  const dirs = await declarations();
  const counts = await Promise.all(
    dirs.map(async (dir) => {
      const files = await Array.fromAsync(
        new Bun.Glob('**/*.d.ts').scan({ cwd: join(dir, TYPES_DIR) }),
      );
      return files.length;
    }),
  );
  console.log(
    `declarations: ${dirs.map((dir, i) => `${join(dir, TYPES_DIR)}（${String(counts[i])}）`).join('・')}（${String(Math.round(performance.now() - started))} ms）`,
  );
}
