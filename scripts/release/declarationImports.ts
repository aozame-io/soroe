/**
 * 型の宣言（scripts/release/declarations.ts が書き出した `dts/`）の中の、ほかのファイルを読む所を確かめる。
 * - 読む先が宣言だけで、相対パスに拡張子まで書いてあるか（1 つでもソースに戻ると、使う側の tsc はそこからまたソースを
 *   検査する。拡張子が無いと、使う側の moduleResolution が node16・nodenext のとき、型が全部消える）
 * - Soroe の開発にだけ要るパッケージ（束ねて配る Valibot など）の名前が出てこないか（使う側には入らないので、型が消える）
 * - Bun の型を読む宣言が、Bun のプラグインの入口からだけ届くか（Node で Vitest を動かす使う側には、`@types/bun` が無い）
 * - 入口の型からたどれない宣言を消す
 */
import { readdir, readFile, rm, rmdir } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';

import { isRecord, publishManifestOf, TYPES_DIR, type Json } from './publishManifest';

const exists = (path: string): Promise<boolean> => Bun.file(path).exists();

// 宣言の中の、ほかのファイルを読む所（from '…'・import('…')・import '…'・reference path="…"）
const SPECIFIER =
  /(?:\bfrom\s*|\bimport\s*\(\s*|^\s*import\s+)['"](?<module>[^'"]+)['"]|<reference\s+path=["'](?<path>[^"']+)["']/gmu;

/** コメントを外す（例のコードの import を数えないため）。宣言に文字列の中の `//` は無いので、これで足りる */
function withoutComments(text: string): string {
  return text.replaceAll(/\/\*[\s\S]*?\*\/|^\s*\/\/(?!\/\s*<reference).*$/gmu, '');
}

const allSpecifiers = (text: string): string[] =>
  [...withoutComments(text).matchAll(SPECIFIER)].map(
    (m) => m.groups?.['module'] ?? m.groups?.['path'] ?? '',
  );

const isInside = (specifier: string): boolean =>
  specifier.startsWith('.') || specifier.startsWith('#');

/** 宣言 1 つが読む先のうち、パッケージの中を指すもの（相対パスと `#…`） */
const insideSpecifiers = (text: string): string[] => allSpecifiers(text).filter(isInside);

/** 宣言 1 つに名前が出てくるパッケージのうち、`devDependencies` にだけあって、使う側に入らないもの */
function devOnly(text: string, published: Json): string[] {
  const names = (key: string): string[] =>
    isRecord(published[key]) ? Object.keys(published[key]) : [];
  // 範囲を書かない任意の peer は peerDependenciesMeta にだけある（@tanstack/react-start）
  const given = new Set(
    ['dependencies', 'peerDependencies', 'peerDependenciesMeta'].flatMap((key) => names(key)),
  );
  const missing = names('devDependencies').filter((name) => !given.has(name));
  return allSpecifiers(text).filter((specifier) =>
    missing.some((name) => specifier === name || specifier.startsWith(`${name}/`)),
  );
}

/** 相対パス（`./a.js`）の先に、宣言（横の a.d.ts）があるか */
const declared = (from: string, specifier: string): Promise<boolean> =>
  /\.[cm]?js$/u.test(specifier)
    ? exists(resolve(dirname(from), specifier).replace(/\.[cm]?js$/u, '.d.ts'))
    : Promise.resolve(false);

/** `#…` の先が宣言か（公開する package.json の imports で引く。`#vendor/a.js` は横の a.d.ts） */
function aliasResolves(dir: string, published: Json, specifier: string): Promise<boolean> {
  const imports = isRecord(published['imports']) ? published['imports'] : {};
  const exact = imports[specifier];
  if (isRecord(exact) && typeof exact['types'] === 'string')
    return Bun.file(join(dir, exact['types'])).exists();
  // oxlint-disable-next-line no-restricted-syntax -- 書いた順に見て、最初に合った別名で決まる
  for (const [key, target] of Object.entries(imports)) {
    const [prefix, suffix] = key.split('*');
    if (suffix === undefined || typeof target !== 'string') continue;
    if (!specifier.startsWith(prefix ?? '') || !specifier.endsWith(suffix)) continue;
    const middle = specifier.slice((prefix ?? '').length, specifier.length - suffix.length);
    const path = join(dir, target.replace('*', middle));
    // ソースに戻る別名は通さない。JS とその横の .d.ts（vendor/）だけ
    if (!/\.[cm]?js$/u.test(path)) return Promise.resolve(false);
    return Bun.file(path.replace(/\.[cm]?js$/u, '.d.ts')).exists();
  }
  return Promise.resolve(false);
}

/**
 * 宣言が、パッケージの中ではほかの宣言だけを、拡張子まで書いて読んでいるか。読む先が無い、拡張子が無い、
 * `.ts` のソースに戻る、または使う側に入らないパッケージを読む所を返す。
 * 1 つでもソースに戻ると、使う側の tsc はそこからまたソースを検査し始める
 */
export async function unclosed(dir: string): Promise<string[]> {
  const root = resolve(dir, TYPES_DIR);
  const published = await publishManifestOf(dir);
  const paths = await Array.fromAsync(new Bun.Glob('**/*.ts').scan({ cwd: root }));
  const bad = await Promise.all(
    paths.map(async (path) => {
      const file = join(root, path);
      const text = await readFile(file, 'utf8');
      const specifiers = insideSpecifiers(text);
      const ok = await Promise.all(
        specifiers.map(async (specifier) => {
          if (specifier.startsWith('#')) return aliasResolves(dir, published, specifier);
          const target = resolve(dirname(file), specifier);
          // dts/ の外に出る相対パスは、公開物の中のソースを指してしまう
          return !relative(root, target).startsWith('..') && (await declared(file, specifier));
        }),
      );
      return [
        ...specifiers.filter((_, i) => ok[i] !== true),
        ...new Set(devOnly(text, published)),
      ].map((specifier) => `${join(dir, TYPES_DIR, path)}: ${specifier}`);
    }),
  );
  return bad.flat();
}

/** exports や imports の値の中の、宣言のフォルダを指す `types`（条件の入れ子もたどる） */
function typesTargets(value: unknown): string[] {
  if (typeof value === 'string') return value.startsWith(`./${TYPES_DIR}/`) ? [value] : [];
  return isRecord(value) ? Object.values(value).flatMap(typesTargets) : [];
}

/** 宣言 1 つが読む、同じ `dts/` の中の宣言（相対パスと、宣言を指す `#…`） */
async function reads(dir: string, published: Json, file: string): Promise<string[]> {
  const imports = isRecord(published['imports']) ? published['imports'] : {};
  const found = insideSpecifiers(await readFile(file, 'utf8')).flatMap((specifier) => {
    if (specifier.startsWith('#'))
      return typesTargets(imports[specifier]).map((t) => resolve(dir, t));
    return [resolve(dirname(file), specifier).replace(/\.[cm]?js$/u, '.d.ts')];
  });
  const there = await Promise.all(found.map(exists));
  return found.filter((_, i) => there[i] === true);
}

/** `files` と、そこからたどれる宣言の全部 */
async function reachable(dir: string, published: Json, files: string[]): Promise<Set<string>> {
  const kept = new Set<string>();
  let next = files;
  // oxlint-disable-next-line no-restricted-syntax -- 1 段ずつたどる（段の中は同時に読む）
  while (next.length > 0) {
    const fresh = [...new Set(next)].filter((file) => !kept.has(file));
    fresh.forEach((file) => {
      kept.add(file);
    });
    // oxlint-disable-next-line no-await-in-loop -- 同上
    const found = await Promise.all(fresh.map((file) => reads(dir, published, file)));
    next = found.flat();
  }
  return kept;
}

/** Bun のプラグインを渡す入口。読むのは Bun で束ねる人だけなので、Bun の型があってよい */
const BUN_PLUGINS = /^\.\/(?:plugins\/.+|.+\/plugin|storybook-compat)$/u;

/** Bun のプラグインではない入口からたどれるのに、Bun の型を読む宣言を返す */
export async function readsBun(dir: string): Promise<string[]> {
  const published = await publishManifestOf(dir);
  const all = isRecord(published['exports']) ? published['exports'] : {};
  const files = Object.entries(all)
    .filter(([name]) => !BUN_PLUGINS.test(name))
    .flatMap(([, value]) => typesTargets(value))
    .map((target) => resolve(dir, target));
  const paths = [...(await reachable(dir, published, files))];
  const texts = await Promise.all(paths.map((file) => readFile(file, 'utf8')));
  return paths
    .filter((_, i) => {
      const text = texts[i] ?? '';
      return allSpecifiers(text).includes('bun') || /\bBun\.\w/u.test(withoutComments(text));
    })
    .map((file) => `${join(dir, relative(resolve(dir), file))}: bun`);
}

/** 中身の無くなったフォルダを、下から消す */
async function removeEmpty(folder: string): Promise<void> {
  const items = await readdir(folder, { withFileTypes: true });
  await Promise.all(
    items.filter((i) => i.isDirectory()).map((i) => removeEmpty(join(folder, i.name))),
  );
  const rest = await readdir(folder);
  if (rest.length === 0) await rmdir(folder);
}

/**
 * 入口（公開する package.json の exports の `types`）からたどれない宣言を消す。消した数を返す。
 * imports の別名（`#ui` など）は使う側からは読めないので入口ではない。残る宣言が読む別名の先だけが残る。
 * `bun build --dts` は、入口が import するファイル全部の宣言を書き出すが、宣言どうしが読み合うのはその一部だけ（実装が使うだけの
 * ファイルの型は、どの入口の型にも出てこない）。小さいファイルは入れるときに 1 つずつ時間とディスクを使うので、配らない
 */
export async function prune(dir: string): Promise<number> {
  const root = resolve(dir, TYPES_DIR);
  const published = await publishManifestOf(dir);
  const kept = await reachable(
    dir,
    published,
    typesTargets(published['exports']).map((target) => resolve(dir, target)),
  );
  const paths = await Array.fromAsync(new Bun.Glob('**/*.ts').scan({ cwd: root }));
  const unused = paths.map((path) => join(root, path)).filter((file) => !kept.has(file));
  await Promise.all(unused.map((file) => rm(file)));
  await removeEmpty(root);
  return unused.length;
}
