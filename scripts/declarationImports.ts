/**
 * 型の宣言（scripts/declarations.ts が書き出した `dts/`）の中の、ほかのファイルを読む所を整えて確かめる。
 * - 相対パスに拡張子を書く（使う側の moduleResolution が node16・nodenext でも解決されるように）
 * - 読む先が宣言だけかを確かめる（1 つでもソースに戻ると、使う側の tsc はそこからまたソースを検査する）
 */
import { readdir, readFile, rm, rmdir, writeFile } from 'node:fs/promises';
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

/** 宣言 1 つが読む先のうち、パッケージの中を指すもの（相対パスと `#…`） */
function insideSpecifiers(text: string): string[] {
  return [...withoutComments(text).matchAll(SPECIFIER)]
    .map((m) => m.groups?.['module'] ?? m.groups?.['path'] ?? '')
    .filter((s) => s.startsWith('.') || s.startsWith('#'));
}

/**
 * 相対パスを、拡張子まで書いた形にする（`./a` → `./a.js`・`./a/index.js`。その横の a.d.ts が読まれる）。
 * 先に宣言が無ければ undefined。`./a.js` や `./Story.svelte` のように、もう拡張子があるものはそのまま返す
 */
async function explicit(from: string, specifier: string): Promise<string | undefined> {
  const base = resolve(dirname(from), specifier);
  if (/\.[cm]?js$/u.test(specifier))
    return (await exists(base.replace(/\.[cm]?js$/u, '.d.ts'))) ? specifier : undefined;
  if (await exists(`${base}.d.ts`)) {
    // 手で書いた、TypeScript ではないファイルの宣言（copyWritten が Story.d.svelte.ts も置く）は、そのままの名前で読む
    const twin = base.replace(/\.(?<ext>[a-z]+)$/u, '.d.$<ext>.ts');
    return twin !== base && (await exists(twin)) ? specifier : `${specifier}.js`;
  }
  if (await exists(join(base, 'index.d.ts'))) return `${specifier.replace(/\/$/u, '')}/index.js`;
  return undefined;
}

/**
 * 宣言の中の相対パスに拡張子を書く。ソースは拡張子なしで import している（バンドラーの解決）が、使う側の
 * moduleResolution が node16・nodenext（`tsc --init` の既定）だと、拡張子の無い相対パスは解決されず、型が全部消える
 */
export async function withExtensions(file: string): Promise<void> {
  const text = await readFile(file, 'utf8');
  const relatives = [...new Set(insideSpecifiers(text).filter((s) => s.startsWith('.')))];
  const written = await Promise.all(relatives.map((specifier) => explicit(file, specifier)));
  let next = text;
  relatives.forEach((specifier, i) => {
    const to = written[i];
    if (to === undefined || to === specifier) return;
    next = next.replaceAll(`'${specifier}'`, `'${to}'`).replaceAll(`"${specifier}"`, `"${to}"`);
  });
  if (next !== text) await writeFile(file, next);
}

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
 * または `.ts` のソースに戻る所を返す。
 * 1 つでもソースに戻ると、使う側の tsc はそこからまたソースを検査し始める
 */
export async function unclosed(dir: string): Promise<string[]> {
  const root = resolve(dir, TYPES_DIR);
  const published = await publishManifestOf(dir);
  const paths = await Array.fromAsync(new Bun.Glob('**/*.ts').scan({ cwd: root }));
  const bad = await Promise.all(
    paths.map(async (path) => {
      const file = join(root, path);
      const specifiers = insideSpecifiers(await readFile(file, 'utf8'));
      const ok = await Promise.all(
        specifiers.map(async (specifier) => {
          if (specifier.startsWith('#')) return aliasResolves(dir, published, specifier);
          const target = resolve(dirname(file), specifier);
          // dts/ の外に出る相対パスは、公開物の中のソースを指してしまう
          return (
            !relative(root, target).startsWith('..') &&
            (await explicit(file, specifier)) === specifier
          );
        }),
      );
      return specifiers
        .filter((_, i) => ok[i] !== true)
        .map((specifier) => `${join(dir, TYPES_DIR, path)}: ${specifier}`);
    }),
  );
  return bad.flat();
}

/** exports や imports の値の中の、宣言のフォルダを指す `types`（条件の入れ子もたどる） */
function typesTargets(value: unknown): string[] {
  if (typeof value === 'string') return value.startsWith(`./${TYPES_DIR}/`) ? [value] : [];
  return isRecord(value) ? Object.values(value).flatMap(typesTargets) : [];
}

/** 宣言 1 つが読む、同じ `dts/` の中の宣言（相対パスと、宣言を指す `#…`）。`.svelte` などは 2 つの名前の両方 */
async function reads(dir: string, published: Json, file: string): Promise<string[]> {
  const imports = isRecord(published['imports']) ? published['imports'] : {};
  const found = insideSpecifiers(await readFile(file, 'utf8')).flatMap((specifier) => {
    if (specifier.startsWith('#'))
      return typesTargets(imports[specifier]).map((t) => resolve(dir, t));
    const base = resolve(dirname(file), specifier);
    return [
      base.replace(/\.[cm]?js$/u, '.d.ts'),
      `${base}.d.ts`,
      base.replace(/\.(?<ext>[a-z]+)$/u, '.d.$<ext>.ts'),
    ];
  });
  const there = await Promise.all(found.map(exists));
  return found.filter((_, i) => there[i] === true);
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
 * tsc は、入口が import するファイル全部の宣言を書き出すが、宣言どうしが読み合うのはその一部だけ（実装が使うだけの
 * ファイルの型は、どの入口の型にも出てこない）。小さいファイルは入れるときに 1 つずつ時間とディスクを使うので、配らない
 */
export async function prune(dir: string): Promise<number> {
  const root = resolve(dir, TYPES_DIR);
  const published = await publishManifestOf(dir);
  const kept = new Set<string>();
  let next = typesTargets(published['exports']).map((target) => resolve(dir, target));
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
  const paths = await Array.fromAsync(new Bun.Glob('**/*.ts').scan({ cwd: root }));
  const unused = paths.map((path) => join(root, path)).filter((file) => !kept.has(file));
  await Promise.all(unused.map((file) => rm(file)));
  await removeEmpty(root);
  return unused.length;
}
