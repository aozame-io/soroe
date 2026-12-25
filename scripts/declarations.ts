/**
 * 型の宣言（.d.ts）を作る（`mise run declarations`）。公開するパッケージに入れて、使う側の型検査に読ませる。
 *
 *   bun scripts/declarations.ts   本体と packages/* の `dts/` を作り直す
 *
 * **なぜ要るか。** Soroe は TypeScript のソースのまま配り、Bun がそれをそのまま動かす。動かすのはそれでよいが、
 * 型検査は別で、package.json の exports が `.ts` を指していると、使う側の `tsc` がそのソースを「使う側の tsconfig」で
 * 検査する（`skipLibCheck` が飛ばすのは `.d.ts` だけ）。`lib` が古い・`@types/bun` を入れていない、といったふつうの
 * 設定で、Soroe の中のエラーが使う側に出ていた。`.d.ts` なら、使う側の設定に関わらず型だけが渡る。
 *
 * **どう入れるか。** 動かすファイルは変えない。公開する package.json の exports に `types` を足すだけ
 * （`"./react": "./src/renderers/react.tsx"` → `{ "types": "./dts/src/renderers/react.d.ts", "default": 元のまま }`）。
 * リポジトリの package.json は `.ts` を指したままにする。書き換えるのは公開のとき（scripts/publishManifest.ts）。
 *
 * `.d.ts` は入口ごとに 1 つに束ねず、ソースと同じ並びのまま `dts/` に置く。入口は 80 以上あり、束ねると同じ型
 * （`Meta` など）が入口の数だけ別の型として写されるうえ、使う側が読まない入口の分まで読むことになる。
 *
 * 書き出したあと、相対パスに拡張子を書き、入口の型からたどれない宣言を消し（tsc は実装が使うだけのファイルの分も書き出す。
 * 約 500 個のうち使う側が読むのは約 200 個）、宣言がソースを読んでいないかを確かめる（scripts/declarationImports.ts）。
 */
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { prune, unclosed, withExtensions } from './declarationImports';
import { entries, isRecord, TYPES_DIR, type Json } from './publishManifest';
import { manifest, packages } from './releasePackages';

// node_modules の下に置く。tsconfig の `types`（bun）を、ここから上にたどって見つけさせるため
const WORK = 'node_modules/.cache/soroe-declarations';

/** TypeScript 7。`typescript` のほうは、API を使う道具のための 6（.github/dependabot.yml） */
const TSC = join(
  dirname(fileURLToPath(import.meta.resolve('@typescript/native/package.json'))),
  'bin/tsc',
);

/** 宣言を作るパッケージ。ソースを exports に持つもの（作ったフォルダを出す ui・icons と、JS の ESLint プラグインは違う） */
export async function declared(): Promise<string[]> {
  const dirs = await packages();
  const found = await Promise.all(
    dirs.map(async (dir) => {
      const { raw, output } = await manifest(dir);
      return output === undefined && entries(raw).length > 0 ? dir : undefined;
    }),
  );
  return found.filter((dir) => dir !== undefined);
}

/** 型の検査の決まり（コメントつきの JSON）。リポジトリの tsconfig.json が extends で読むもの */
const RULES = 'node_modules/@aozame/dev-tools/tsconfig.json';

/** 型の検査の決まりの compilerOptions */
async function compilerOptions(): Promise<Json> {
  const parsed: unknown = Bun.JSONC.parse(await readFile(RULES, 'utf8'));
  const options = isRecord(parsed) ? parsed['compilerOptions'] : undefined;
  if (!isRecord(options)) throw new Error(`${RULES}: compilerOptions が読めない`);
  return options;
}

/** 全部のパッケージの入口から、宣言を 1 回の tsc で WORK/out に書く（リポジトリと同じ並び） */
async function emit(dirs: readonly string[]): Promise<string> {
  const out = resolve(WORK, 'out');
  await rm(WORK, { recursive: true, force: true });
  await mkdir(WORK, { recursive: true });
  const manifests = await Promise.all(dirs.map(manifest));
  const files = dirs.flatMap((dir, i) =>
    entries(manifests[i]?.raw ?? {}).map((entry) => resolve(dir, entry)),
  );
  const options = await compilerOptions();
  const config = join(WORK, 'tsconfig.json');
  await writeFile(
    config,
    JSON.stringify({
      compilerOptions: {
        ...options,
        noEmit: false,
        declaration: true,
        emitDeclarationOnly: true,
        outDir: out,
        rootDir: resolve('.'),
        // bin/ の JS は入口ではない
        allowJs: false,
        checkJs: false,
        // 検査は typecheck がする。ここは書き出すだけ
        noUnusedLocals: false,
        noUnusedParameters: false,
      },
      files,
      // `*.css`・`*.vue` などの import に型を付ける宣言
      include: [resolve('types')],
    }),
  );
  const tsc = Bun.spawn([process.execPath, TSC, '-p', config], {
    stdout: 'pipe',
    stderr: 'inherit',
  });
  const [text, code] = await Promise.all([new Response(tsc.stdout).text(), tsc.exited]);
  if (code !== 0) {
    process.stderr.write(text);
    throw new Error(
      '型の宣言を書き出せない。上のエラーの所に型を書く（公開する値の型は、名前で書けるものにする）',
    );
  }
  return out;
}

// TypeScript ではないファイルの宣言（Story.svelte.d.ts の `.svelte.d.ts`）
const ARBITRARY = /\.(?<ext>[a-z]+)\.d\.ts$/u;

/**
 * 手で書いた宣言（`Story.svelte.d.ts` など）を、ソースの同じフォルダから写す。
 * tsc は、入力の `.d.ts` を出力に写さない。書き出した宣言はそれを相対パスで読む
 */
async function copyWritten(dir: string): Promise<void> {
  const to = join(dir, TYPES_DIR);
  const emitted = await Array.fromAsync(new Bun.Glob('**/*.d.ts').scan({ cwd: to }));
  const folders = [...new Set(emitted.map((path) => dirname(path)))];
  await Promise.all(
    folders.map(async (folder) => {
      const written = await Array.fromAsync(
        new Bun.Glob('*.d.ts').scan({ cwd: join(dir, folder) }),
      );
      // `./Story.svelte` の宣言は、moduleResolution が node16・nodenext だと Story.d.svelte.ts という名前で探される
      const twins = written.filter((name) => ARBITRARY.test(name));
      await Promise.all([
        ...written.map((name) => cp(join(dir, folder, name), join(to, folder, name))),
        ...twins.map((name) =>
          cp(join(dir, folder, name), join(to, folder, name.replace(ARBITRARY, '.d.$<ext>.ts'))),
        ),
      ]);
    }),
  );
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
      await copyWritten(dir);
      // `.d.svelte.ts` も宣言
      const files = await Array.fromAsync(new Bun.Glob('**/*.ts').scan({ cwd: to }));
      await Promise.all(files.map((path) => withExtensions(join(to, path))));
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
  const found = await Promise.all(dirs.map(unclosed));
  const bad = found.flat();
  if (bad.length > 0)
    throw new Error(`型の宣言が、宣言ではないものを読んでいる:\n${bad.join('\n')}`);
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
