/**
 * 型の宣言（scripts/declarations.ts が書き出した `dts/`）の中の、ほかのファイルを読む所を整えて確かめる。
 * - 相対パスに拡張子を書く（使う側の moduleResolution が node16・nodenext でも解決されるように）
 * - 読む先が宣言だけかを確かめる（1 つでもソースに戻ると、使う側の tsc はそこからまたソースを検査する）
 */
import { readFile, writeFile } from 'node:fs/promises';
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
  for (const [i, specifier] of relatives.entries()) {
    const to = written[i];
    if (to === undefined || to === specifier) continue;
    next = next.replaceAll(`'${specifier}'`, `'${to}'`).replaceAll(`"${specifier}"`, `"${to}"`);
  }
  if (next !== text) await writeFile(file, next);
}

/** `#…` の先が宣言か（公開する package.json の imports で引く。`#vendor/a.js` は横の a.d.ts） */
function aliasResolves(dir: string, published: Json, specifier: string): Promise<boolean> {
  const imports = isRecord(published['imports']) ? published['imports'] : {};
  const exact = imports[specifier];
  if (isRecord(exact) && typeof exact['types'] === 'string')
    return Bun.file(join(dir, exact['types'])).exists();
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
