/**
 * 公開する package.json を作る（scripts/release/packTarball.ts と scripts/release/releaseTarballs.ts）。リポジトリのものとの違いは、型の宣言
 * （scripts/release/declarations.ts が作る `dts/`）を exports に足すことと、開発用の項目を外すこと。
 *
 * リポジトリの package.json は `.ts` を指したままにする。リポジトリの中の型検査が、作った時点の古い `.d.ts` ではなく
 * ソースを読むようにするため。動かすファイル（`default`）は公開物でも変えない。
 *
 * 依存のパッケージは import しない（scripts/release/release.ts から読まれる）。試験は tests/repo/publishManifest.test.ts。
 */
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

/** パッケージの中の、宣言を置くフォルダ（package.json の files にも書く） */
export const TYPES_DIR = 'dts';

export type Json = Record<string, unknown>;

export function isRecord(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** TypeScript のソース（`.d.ts` は違う）を指しているか。`*` を含む書き方は 1 つのファイルではないので違う */
function isSource(target: unknown): target is string {
  return (
    typeof target === 'string' &&
    /\.tsx?$/u.test(target) &&
    !target.endsWith('.d.ts') &&
    !target.includes('*')
  );
}

/** ソースの場所（`./src/a.tsx`）から、その宣言の場所（`./dts/src/a.d.ts`） */
export function declarationOf(target: string): string {
  return `./${TYPES_DIR}/${target.replace(/^\.\//u, '').replace(/\.tsx?$/u, '.d.ts')}`;
}

/** exports や imports の値の中の、ソースを指す所を全部（条件の入れ子もたどる） */
function sources(value: unknown): string[] {
  if (isSource(value)) return [value];
  if (!isRecord(value)) return [];
  return Object.values(value).flatMap(sources);
}

/** exports が指すソース。これが宣言を作る入口になる */
export function entries(raw: Json): string[] {
  return [...new Set(sources(raw['exports']))];
}

/**
 * exports や imports の値の、ソースを指す所に `types` を足す。`has` が偽を返す宣言は足さない。
 * - `"./a.ts"` → `{ types: "./dts/a.d.ts", default: "./a.ts" }`
 * - `{ types: "./a.ts", default: "./a.js" }` → `types` だけを宣言に替える
 */
function typed(value: unknown, has: (declaration: string) => boolean, key = ''): unknown {
  if (isSource(value)) {
    const declaration = declarationOf(value);
    if (!has(declaration)) return value;
    return key === 'types' ? declaration : { types: declaration, default: value };
  }
  if (!isRecord(value)) return value;
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, typed(v, has, k)]));
}

/**
 * 公開する package.json。リポジトリのものとの違いは次のとおり。
 * - exports のソースに `types` を足し、files に宣言のフォルダを足す。宣言が無ければ止める（作り忘れたまま出さない）
 * - imports（`#ui` など、パッケージの中だけの別名）は、宣言があるものだけ `types` を足す。宣言が別名で読む先が
 *   ソースに戻らないようにするため。宣言から読まれない別名はソースのまま（allClosed が確かめる）
 * - workspaces を外す。開発用で、残すと yarn 1 が入れるときに警告を出す
 */
export function publishManifest(raw: Json, has: (declaration: string) => boolean): Json {
  const missing = entries(raw)
    .map(declarationOf)
    .filter((d) => !has(d));
  if (missing.length > 0)
    throw new Error(
      `${String(raw['name'])}: 型の宣言が無い（${missing.slice(0, 3).join('・')}${missing.length > 3 ? ' ほか' : ''}）。先に bun scripts/release/declarations.ts で作る`,
    );
  const { workspaces: _w, '//workspaces': _c, ...rest } = raw;
  const files: unknown[] = Array.isArray(raw['files']) ? raw['files'] : [];
  return {
    ...rest,
    ...(entries(raw).length === 0 ? {} : { files: [...files, TYPES_DIR] }),
    ...(raw['exports'] === undefined ? {} : { exports: typed(raw['exports'], has) }),
    ...(raw['imports'] === undefined ? {} : { imports: typed(raw['imports'], has) }),
  };
}

/** そのパッケージの、公開する package.json（いまある宣言で） */
export async function publishManifestOf(dir: string): Promise<Json> {
  const raw: unknown = JSON.parse(await readFile(join(dir, 'package.json'), 'utf8'));
  if (!isRecord(raw)) throw new Error(`${join(dir, 'package.json')}: オブジェクトではない`);
  const paths = await Array.fromAsync(new Bun.Glob(`${TYPES_DIR}/**/*.d.ts`).scan({ cwd: dir }));
  const found = new Set(paths.map((path) => `./${path}`));
  return publishManifest(raw, (declaration) => found.has(declaration));
}

/**
 * 公開する package.json を書いてから `fn` を動かし、終わったら（落ちても）元に戻す。
 * tarball を作るとき（scripts/release/packTarball.ts）に使う
 */
export async function withPublishManifest<T>(dir: string, fn: () => Promise<T>): Promise<T> {
  const path = join(dir, 'package.json');
  const original = await readFile(path, 'utf8');
  await writeFile(path, `${JSON.stringify(await publishManifestOf(dir), null, 2)}\n`);
  try {
    return await fn();
  } finally {
    await writeFile(path, original);
  }
}
