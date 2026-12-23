/**
 * サイトと例のカタログに付ける日本語の書体（Noto Sans JP、SIL OFL 1.1）。`mise run site:build` が作る。
 * Soroe 本体（npm のパッケージ）には入れない。利用者のカタログの日本語は、端末のフォントで出る。
 *
 * 全部で 5 MB あり、元のファイルの分け方のままだと 1 ページで 600 KB ほど要る。そこで 2 段にする。
 * - サイトと例に出てくる字は、それだけを抜き出した小さなファイルから取る（`FONT_CSS`）
 * - 残りの字は、元のファイルのまま置く（`REST_CSS`）。例のカタログでは Controls などに好きな字を打てるので、
 *   抜き出した字に無いものが打たれたら、その字の入ったファイルだけをブラウザが取る
 */
import { mkdir } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import subsetFont from 'subset-font';

import { FONT_CSS, REST_CSS } from './meta';

/** 例の CSS も、日本語を出すものはこの名前を最初に書く（Fontsource の名前） */
const FAMILY = 'Noto Sans JP Variable';

/** 字を集めるファイル。画面の言葉、ガイド、例のカタログ */
const TEXTS = [
  'docs/ja/**/*.md',
  'site/*.ts',
  'src/client/locales/ja.ts',
  'packages/{ui,ui-catalog}/**/*.{ts,tsx,mdx}',
  'packages/ui-catalog/texts/ja.md',
  'examples/**/*.{ts,tsx,js,jsx,vue,svelte,astro,mdx,json,html}',
];

/** 中国語だけのファイル。中国語の画面は、この書体を使わない */
const CHINESE = /\/zh\/|Zh\.ts$/u;

/** これより前は英字と記号。英語の画面にも出るので、この書体では受け持たない */
const FIRST = 0x2e_80;
const JAPANESE = /[\u3000-\u30FF\u3400-\u9FFF\uF900-\uFAFF\uFF01-\uFF60]/gu;

/** `U+3000-3002, U+4e00` → 含まれる符号位置 */
export function codePoints(range: string): number[] {
  return range.split(',').flatMap((part) => {
    const [from = '', to = from] = part.trim().replace(/^U\+/iu, '').split('-');
    const start = Number.parseInt(from, 16);
    return Array.from({ length: Number.parseInt(to, 16) - start + 1 }, (_, i) => start + i);
  });
}

async function usedCharacters(root: string): Promise<Set<number>> {
  const files = await Promise.all(
    TEXTS.map((pattern) => Array.fromAsync(new Bun.Glob(pattern).scan({ cwd: root }))),
  );
  const texts = await Promise.all(
    files
      .flat()
      .filter((file) => !file.includes('node_modules') && !CHINESE.test(file))
      .map((file) => Bun.file(join(root, file)).text()),
  );
  const found = texts.flatMap((text) => text.match(JAPANESE) ?? []);
  return new Set(found.map((char) => char.codePointAt(0) ?? 0));
}

/** 元の CSS の `@font-face` ごとの、ファイルと受け持つ字 */
export function pieces(css: string): { file: string; range: string }[] {
  return Array.from(
    css.matchAll(
      /@font-face\s*\{[^}]*url\((?<file>[^)]+)\)[^}]*unicode-range:\s*(?<range>[^;}]+)/gu,
    ),
    ({ groups }) => ({ file: groups?.['file'] ?? '', range: groups?.['range'] ?? '' }),
  );
}

/** 符号位置（昇順）→ `U+3042-3044,U+4e00` */
export function unicodeRange(chars: number[]): string {
  const runs: [number, number][] = [];
  for (const char of chars) {
    const last = runs.at(-1);
    if (last?.[1] === char - 1) last[1] = char;
    else runs.push([char, char]);
  }
  return runs
    .map(([from, to]) => `U+${from.toString(16)}${from === to ? '' : `-${to.toString(16)}`}`)
    .join(',');
}

function fontFace(file: string, chars: number[]): string {
  return `@font-face{font-family:"${FAMILY}";font-weight:400 700;font-display:swap;src:url("${file}") format("woff2");unicode-range:${unicodeRange(chars)}}`;
}

/**
 * `dist` に書体と CSS を書く。英字は入れない（Geist のまま）。日本語のページと、画面を日本語にした
 * カタログだけがこの書体を使う。英語や中国語のページは CSS だけを読み、書体は取らない。
 */
export async function writeJapaneseFont(root: string, dist: string): Promise<void> {
  const source = fileURLToPath(import.meta.resolve('@fontsource-variable/noto-sans-jp/index.css'));
  const used = await usedCharacters(root);
  const folder = join(dist, dirname(FONT_CSS));
  await mkdir(folder, { recursive: true });
  const faces = await Promise.all(
    pieces(await Bun.file(source).text()).map(async ({ file, range }) => {
      const all = codePoints(range).filter((c) => c >= FIRST);
      const chars = all.filter((c) => used.has(c));
      const rest = all.filter((c) => !used.has(c));
      const whole = Bun.file(join(dirname(source), file));
      const wholeName = `ja-rest-${basename(file)}`;
      if (rest.length > 0) await Bun.write(join(folder, wholeName), whole);
      const restFace = rest.length > 0 ? fontFace(wholeName, rest) : '';
      if (chars.length === 0) return { usedFace: '', restFace };
      const font = await subsetFont(
        Buffer.from(await whole.bytes()),
        String.fromCodePoint(...chars),
        { targetFormat: 'woff2', variationAxes: { wght: { min: 400, max: 700 } } },
      );
      const name = `ja-${Bun.hash(font).toString(36)}.woff2`;
      await Bun.write(join(folder, name), font);
      return { usedFace: fontFace(name, chars), restFace };
    }),
  );
  await Bun.write(join(folder, 'OFL.txt'), Bun.file(join(dirname(source), 'LICENSE')));
  await Bun.write(join(dist, REST_CSS), faces.map((face) => face.restFace).join('\n'));
  await Bun.write(
    join(dist, FONT_CSS),
    `${faces.map((face) => face.usedFace).join('\n')}
:root:lang(ja),:root[data-soroe-locale="ja"]{--soroe-font:"Soroe Sans","${FAMILY}",system-ui,sans-serif;--soroe-font-mono:"Soroe Mono","${FAMILY}",ui-monospace,monospace}
`,
  );
}

/** カタログの 2 つのページ（画面とプレビュー）に、書体の CSS を足す。`base` はサイトの根 */
export async function linkJapaneseFont(catalog: string, base: string): Promise<void> {
  const links = [FONT_CSS, REST_CSS]
    .map((file) => `<link rel="stylesheet" href="${base}${file}">`)
    .join('\n');
  await Promise.all(
    ['index.html', 'iframe.html'].map(async (page) => {
      const file = Bun.file(join(catalog, page));
      const html = await file.text();
      await file.write(html.replace('</head>', `${links}\n</head>`));
    }),
  );
}
