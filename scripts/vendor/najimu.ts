/**
 * vendor/ui/: Najimu（@najimu/*）のうち、Soroe の画面が使う部品だけを束ねる（scripts/vendor.ts が呼ぶ）。
 * 何を使うかは、scripts/vendor/ui/ の入口に名前で並べる。
 *
 * 束ねるときに、名前の `najimu` を `soroe` に替える（CSS の変数・クラス・data 属性・書体）。プレビューのページは、使う人の
 * ストーリーと文書を分け合う。使う人のアプリも Najimu で出来ていると、版の違う同じ名前の CSS がぶつかるため。
 * `--soroe-*` は、使う人がテーマで上書きできる公開の名前でもある。
 *
 * `@layer` も外す。レイヤーの中の決まりは、使う人の `button { … }` のようなレイヤーの無い決まりに必ず負けて、
 * docs のページの部品がストーリーの CSS で崩れる。
 */
import { copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';

import type { BunPlugin } from 'bun';

import { bundleTypes } from './bundleTypes';

const ENTRIES = 'scripts/vendor/ui';
const DOM = 'node_modules/@najimu/ui/dom';
const THEME = 'node_modules/@najimu/theme';
/** Soroe の画面だけの色。Najimu のトークンに重ねる */
export const PALETTE = 'scripts/vendor/palette.css';
/** Soroe の画面だけの、文字・アイコン・ボタンの大きさ。同じように重ねる */
export const SIZES = 'scripts/vendor/sizes.css';
/** Soroe が、部品を通さずにクラスの名前で使うもの（src/ui/compat/components.ts など） */
const CLASSES = new Set([
  'badge',
  'button',
  'field',
  'icons',
  'menu',
  'table',
  'tabs',
  'toolSelect',
  'toolbar',
]);

/**
 * いつも一緒に読む入口。まとめて束ね、両方が使うコードを 1 つにする。ほかの入口は 1 つずつ束ねる。画面を開いて
 * から読むものどうしが、互いを連れてこないように
 */
const TOGETHER = [
  ['devices', 'diff', 'jsx'],
  ['color', 'inspect', 'overlay', 'pixel', 'vision'],
];

const entryOf = (name: string): string => join(ENTRIES, `${name}.ts`);

/** `@najimu/...` のパッケージの名前と、置き場所のパスは替えない */
const renamed = (text: string): string =>
  text
    .replaceAll(/(?<!@)najimu(?!\/)/gu, 'soroe')
    .replaceAll('Najimu Sans', 'Soroe Sans')
    .replaceAll('Najimu Mono', 'Soroe Mono');

/** 全体を包む `@layer najimu { … }` を外す */
function unlayered(css: string, file: string): string {
  const open = '@layer najimu {';
  const text = css.trim();
  if (!text.startsWith(open) || !text.endsWith('}'))
    throw new Error(`${file} が ${open} で包まれていない`);
  return `${text.slice(open.length, -1).trim()}\n`;
}

const SCHEMES =
  /@media not print\{[^{}]+\{color-scheme:dark\}\}|(?:[^{}]|\{\})+\{color-scheme:(?:light|dark)\}/gu;

/** トークン。文書の配色（`color-scheme`）は、プレビューではストーリーのものなので、別のファイルに分ける */
async function writeTokens(out: string): Promise<void> {
  const file = join(THEME, 'styles.css');
  const css = renamed(unlayered(await readFile(file, 'utf8'), file));
  const schemes = css.match(SCHEMES) ?? [];
  if (schemes.length !== 2) throw new Error(`${file} の color-scheme が 2 つでない`);
  const own = await Promise.all([PALETTE, SIZES].map((path) => readFile(path, 'utf8')));
  await writeFile(
    join(out, 'tokens.css'),
    `${css.replaceAll(SCHEMES, '')}${own.join('').replaceAll(/\/\*.*?\*\/\n/gsu, '')}`,
  );
  await writeFile(join(out, 'scheme.css'), `${schemes.join('\n')}\n`);
  await writeFile(
    join(out, 'fonts.css'),
    renamed(await readFile(join(THEME, 'fonts.css'), 'utf8')),
  );
  await mkdir(join(out, 'fonts'));
  const fonts = await readdir(join(THEME, 'fonts'));
  await Promise.all(
    fonts.map((name) => copyFile(join(THEME, 'fonts', name), join(out, 'fonts', renamed(name)))),
  );
}

/**
 * 差分の部品が、要るときに読むもののうち束ねるもの。色を付けるのは docs のページ（MDX と Markdown。中のタグのために
 * xml も読む）だけなので、ほかの言語は束ねない。使わないコメントの部品も同じ
 */
const LOADED_LATER = new Set(['core', 'markdown', 'xml']);
const onlyUsed = (code: string): string =>
  code.replaceAll(/import\("\.\.?\/(?:highlight\/)?(\w+)\.js"\)/gu, (whole, name: string) =>
    LOADED_LATER.has(name) ? whole : 'Promise.resolve({})',
  );

/** CSS は束ねずに残し、使う側の束ね方に任せる（使った部品の CSS だけが入る）。Preact は Soroe が持つものを使う */
const outside = (styles: Map<string, string>): BunPlugin => ({
  name: 'najimu-outside',
  setup(build) {
    build.onResolve({ filter: /^preact(?:\/.+)?$/u }, () => ({
      path: '../preact.js',
      external: true,
    }));
    build.onResolve({ filter: /\.css$/u }, async ({ path, resolveDir }) => {
      // トークンは、画面ごとに Soroe が先に読む
      if (path.startsWith('@najimu/theme/')) return { path, namespace: 'nothing' };
      const file = await Bun.resolve(path, resolveDir);
      styles.set(basename(file), file);
      return { path: `./styles/${basename(file)}`, external: true };
    });
    build.onLoad({ filter: /@najimu[\\/]code[\\/].*\.js$/u }, async ({ path }) => ({
      contents: onlyUsed(await readFile(path, 'utf8')),
      loader: 'js',
    }));
    build.onLoad({ filter: /.*/u, namespace: 'nothing' }, () => ({ contents: '', loader: 'js' }));
  },
});

type Bundled = { dirs: string[]; styles: Map<string, string> };

/** 入口を束ねて `out` に書く。2 つ以上なら、共通のところを chunk に分ける */
async function bundle(entries: string[], out: string): Promise<Bundled> {
  const styles = new Map<string, string>();
  const result = await Bun.build({
    entrypoints: entries,
    target: 'browser',
    format: 'esm',
    splitting: entries.length > 1,
    naming: { entry: '[name].[ext]', chunk: 'chunk-[hash].[ext]' },
    plugins: [outside(styles)],
    metafile: true,
  });
  if (!result.success) throw new AggregateError(result.logs, entries.join(', '));
  await Promise.all(
    result.outputs.map(async (file) =>
      writeFile(join(out, basename(file.path)), renamed(await file.text())),
    ),
  );
  const dirs = Object.keys(result.metafile?.inputs ?? {}).flatMap(
    (input) => /^.*node_modules\/(?:@[^/]+\/)?[^/]+/u.exec(input.replaceAll('\\', '/')) ?? [],
  );
  return { dirs, styles };
}

/** `.soroe-badge-is-danger` などのクラスを、部品の中の名前（`is-danger`）から引く表と、その型 */
function classTable(name: string, css: string): { js: string; types: string } {
  const found = css.matchAll(
    new RegExp(String.raw`\.(soroe-${name}(?:-([\w-]+))?)(?![\w-])`, 'gu'),
  );
  const classes = new Map([...found].map(([, full = '', own = name]) => [own, full]));
  const lines = [...classes]
    .toSorted(([a], [b]) => (a < b ? -1 : 1))
    .map(([own, full]) => `  ${JSON.stringify(own)}: ${JSON.stringify(full)}`);
  return {
    js: `import './${name}.css';\nexport default {\n${lines.join(',\n')}\n};\n`,
    // 名前を並べて書き、Najimu が名前を変えたら型の検査で気づけるようにする
    types: `declare const classes: {\n${lines.join(';\n')};\n};\nexport default classes;\n`,
  };
}

/** `vendor/ui/` を書く。束ねたパッケージのフォルダを返す（ライセンスの一覧に使う） */
export async function vendorNajimu(out: string): Promise<string[]> {
  await mkdir(join(out, 'styles'), { recursive: true });
  const [entries, dom] = await Promise.all([readdir(ENTRIES), readdir(DOM)]);
  const own = entries.map((name) => join(ENTRIES, name));
  // DOM の部品は 1 つずつ分ける。`h` だけを使うページに、全部の部品の CSS が入らないように
  const parts = dom.filter(
    (name) =>
      name.endsWith('.js') &&
      !name.startsWith('chunk-') &&
      !own.includes(join(ENTRIES, name.replace(/js$/u, 'ts'))),
  );
  const index = entryOf('index');
  const bundled = await Promise.all([
    bundle([index, ...parts.map((name) => join(DOM, name))], out),
    ...TOGETHER.map((names) => bundle(names.map(entryOf), out)),
    ...own
      .filter((entry) => entry !== index && !TOGETHER.flat().map(entryOf).includes(entry))
      .map((entry) => bundle([entry], out)),
  ]);
  const styles = new Map(bundled.flatMap((one) => [...one.styles]));
  await Promise.all(
    [...styles].map(async ([name, file]) => {
      const css = renamed(unlayered(await readFile(file, 'utf8'), file));
      await writeFile(join(out, 'styles', name), css);
      const part = basename(name, '.css');
      if (!CLASSES.has(part)) return;
      const { js, types } = classTable(part, css);
      await writeFile(join(out, 'styles', `${part}.js`), js);
      await writeFile(join(out, 'styles', `${part}.d.ts`), types);
    }),
  );
  await writeTokens(out);
  // アドオンの作者が読む型（`h`・`toolButton` など）は、Najimu を入れていなくても読めるように中まで書く
  await writeFile(join(out, 'index.d.ts'), renamed(await bundleTypes(index, { inline: true })));
  // ほかは、このリポジトリの型の検査だけが読む
  await Promise.all(
    own
      .filter((entry) => entry !== index)
      .map((entry) => copyFile(entry, join(out, `${basename(entry, '.ts')}.d.ts`))),
  );
  await writeFile(
    join(out, 'package.json'),
    `${JSON.stringify({ type: 'module', sideEffects: ['*.css'] }, undefined, 2)}\n`,
  );
  return [...new Set([...bundled.flatMap(({ dirs }) => dirs), THEME])];
}
