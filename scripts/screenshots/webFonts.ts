/**
 * 撮る画面の書体。撮る端末に入っている書体に頼らず、ウェブフォントを読ませる。
 *
 * クラウドの環境には日本語の書体が無く、日本語が中国語の書体（WenQuanYi Zen Hei）で写っていたことがある。
 * 読ませるだけでは、書体の並びの書き漏れに気づけないので、撮る前に、実際に描かれた書体を Chrome に聞く（`checkFonts`）。
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { BrowserContext, CDPSession, Frame, Page } from '@playwright/test';

import { pieces } from '../../site/japaneseFont';
import type { Locale } from './ui';

const cssOf = (name: string, from: string): string =>
  fileURLToPath(import.meta.resolve(`@fontsource-variable/${name}/index.css`, from));
const SITE = new URL('../../site/package.json', import.meta.url).href;
const SOURCES = {
  ja: cssOf('noto-sans-jp', SITE),
  zh: cssOf('noto-sans-sc', import.meta.url),
  ar: cssOf('noto-sans-arabic', import.meta.url),
  serif: cssOf('noto-serif-jp', import.meta.url),
};
type Script = keyof typeof SOURCES;

const isScript = (name: string): name is Script => Object.hasOwn(SOURCES, name);

/** 後に足した書体ほど先に使われる。日本語と中国語の両方にある字は、画面の言語の字形で出す */
const ORDER: Record<Locale, Script[]> = {
  en: ['serif', 'ar', 'zh', 'ja'],
  ja: ['serif', 'ar', 'zh', 'ja'],
  zh: ['serif', 'ar', 'ja', 'zh'],
};

/**
 * 画面の CSS が書いている書体の名前。端末の書体の名前にも、ウェブフォントを割り当てる。
 * 1 つ目は公開しているガイドとショーケースの書体（site/japaneseFont.ts）、残りは Soroe の既定の並び（src/theming.ts）
 */
const FAMILIES = [
  'Noto Sans JP Variable',
  'Hiragino Sans',
  'PingFang SC',
  'BIZ UDGothic',
  // Najimu の部品（測る・調べる）の札。Chrome は、この 2 つを端末の書体ではなく、ただの名前として探す
  'ui-monospace',
  'ui-sans-serif',
];
/** 明朝の見本（examples/themes/sumi）。英字も明朝で出す */
const SERIF_FAMILIES = ['Hiragino Mincho ProN'];

/** これより前は英字と記号。Geist で出す */
const FIRST = 0x6_00;

type Face = { script: Script; file: string; range: string; families: string[] };

/** `U+20-7E, U+3000` から、英字と記号を除く */
export const withoutLatin = (range: string): string =>
  range
    .split(',')
    .map((part) => part.trim())
    .filter((part) => {
      const start = Number.parseInt(part.slice(2), 16);
      // 矢印や引用符（U+2000 台）も、英字の書体と並びの続きに任せる
      return start >= FIRST && !(start >= 0x20_00 && start < 0x2e_80);
    })
    .join(', ');

async function facesOf(script: Script): Promise<Face[]> {
  const css = await Bun.file(SOURCES[script]).text();
  const serif = script === 'serif';
  const families = serif ? SERIF_FAMILIES : FAMILIES;
  return pieces(css)
    .map(({ file, range }) => ({
      script,
      file,
      range: serif ? range : withoutLatin(range),
      families,
    }))
    .filter(({ range }) => range !== '');
}

/** 書体のファイルを配る。Service Worker（msw）の中からも読めるように、`page.route` ではなく本物のサーバーにする */
function serveFonts(): Bun.Server<undefined> {
  return Bun.serve({
    port: 0,
    async fetch(request) {
      const [, script = '', ...rest] = new URL(request.url).pathname.split('/');
      if (!isScript(script)) return new Response(null, { status: 404 });
      const file = Bun.file(join(dirname(SOURCES[script]), ...rest));
      if (!(await file.exists())) return new Response(null, { status: 404 });
      return new Response(file, {
        headers: { 'access-control-allow-origin': '*', 'cache-control': 'max-age=31536000' },
      });
    },
  });
}

type Injected = { base: string; faces: Face[] };

/**
 * ブラウザーの中で動く。`display: block` なので、読み終わる前に別の書体で描くことは無い。
 * 同じ文書で 2 度呼ばれても、足すのは 1 度だけ
 */
function addFaces({ base, faces }: Injected): void {
  const first = faces[0]?.families[0] ?? '';
  if (
    [...document.fonts].some(({ family, display }) => family.includes(first) && display === 'block')
  )
    return;
  faces.forEach(({ script, file, range, families }) => {
    families.forEach((family) => {
      const source = `url("${base}${script}/${file}") format("woff2")`;
      document.fonts.add(
        new FontFace(family, source, { weight: '100 900', unicodeRange: range, display: 'block' }),
      );
    });
  });
}

let server: Bun.Server<undefined> | undefined;

/** 開いた枠にも足す。中のフレームは、初めの空の文書と `window` を使い回すと、`addInitScript` が動かないことがある */
function injectIntoFrames(page: Page, fonts: Injected): void {
  const inject = async (frame: Frame): Promise<void> => {
    try {
      await frame.evaluate(addFaces, fonts);
    } catch {
      // 足す前に閉じた枠は、撮る画面に無い
    }
  };
  page.on('framenavigated', (frame) => {
    void inject(frame);
  });
}

/** `target` で開くどの画面でも、日本語・中国語・アラビア語をウェブフォントで出す。ページを開く前に呼ぶ */
export async function injectWebFonts(target: BrowserContext | Page, locale: Locale): Promise<void> {
  if (server === undefined) {
    server = serveFonts();
    // 撮り終わったら、このサーバーを待たずに終わる
    server.unref();
  }
  const faces = await Promise.all(ORDER[locale].map(facesOf));
  const fonts = { base: server.url.href, faces: faces.flat() };
  await target.addInitScript(addFaces, fonts);
  if ('newPage' in target) {
    target.on('page', (page) => {
      injectIntoFrames(page, fonts);
    });
  } else injectIntoFrames(target, fonts);
}

type DomNode = {
  nodeId: number;
  nodeType: number;
  nodeValue: string;
  children?: DomNode[];
  shadowRoots?: DomNode[];
  contentDocument?: DomNode;
};
/** `all` は、中の要素の文字まで含む（Chrome が答える字の数もそう数える） */
type Written = { nodeId: number; text: string; all: string };

const TEXT = 3;
/** 端末の書体で出てはいけない字。英字は、端末の書体で出すと決めている例（system-ui）があるので見ない */
const OURS = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Arabic}]/u;

const textOf = (node: DomNode): string =>
  node.nodeType === TEXT ? node.nodeValue : (node.children ?? []).map(textOf).join('');

/** 日本語・中国語・アラビア語を直に書いている要素 */
export function writtenIn(node: DomNode): Written[] {
  const children = node.children ?? [];
  const text = children
    .filter(({ nodeType }) => nodeType === TEXT)
    .map(textOf)
    .join('');
  const inside = [
    ...children,
    ...(node.shadowRoots ?? []),
    ...(node.contentDocument === undefined ? [] : [node.contentDocument]),
  ].flatMap(writtenIn);
  return OURS.test(text) ? [{ nodeId: node.nodeId, text, all: textOf(node) }, ...inside] : inside;
}

/** 端末の書体が受け持ってよい数。矢印や絵文字のように、ウェブフォントに無い字と、英字と空白だけ（Chrome は空白も 1 字と数える） */
const others = (text: string): number =>
  text.replaceAll(new RegExp(OURS, 'gu'), '').replaceAll(/\s+/gu, ' ').length;

async function strangers(session: CDPSession): Promise<string[]> {
  await session.send('DOM.enable');
  await session.send('CSS.enable');
  const { root } = await session.send('DOM.getDocument', { depth: -1, pierce: true });
  const found = await Promise.all(
    writtenIn(root).map(async ({ nodeId, text, all }) => {
      const { fonts } = await session
        .send('CSS.getPlatformFontsForNode', { nodeId })
        // 調べている間に描き直された要素は、もう無い
        .catch(() => ({ fonts: [] }));
      const local = fonts.filter(({ isCustomFont }) => !isCustomFont);
      const glyphs = local.reduce((sum, { glyphCount }) => sum + glyphCount, 0);
      return glyphs > others(all)
        ? [`「${text.trim().slice(0, 30)}」が ${local.map((f) => f.familyName).join('・')}`]
        : [];
    }),
  );
  return found.flat();
}

/** どれかの枠で、書体を読んでいる途中か */
async function isLoading(page: Page): Promise<boolean> {
  const states = await Promise.all(
    page.frames().map((frame) =>
      // 調べている間に消えた枠は数えない
      frame.evaluate(() => document.fonts.status === 'loading').catch(() => false),
    ),
  );
  return states.includes(true);
}

/** 読み終わるのを待つ長さ。枠の多い一覧では、書体を読む枠も多い */
const LOADING_MS = 15_000;
/** 読み終わってから、描き直されるのを待つ長さ */
const REDRAW_MS = 1000;

/**
 * いま見えている日本語・中国語・アラビア語に、端末の書体で描かれたものがあれば止める。
 * 読み込み中の書体は、端末の書体として答えが返るので、出そろうまで聞き直す
 */
export async function checkFonts(page: Page): Promise<void> {
  const session = await page.context().newCDPSession(page);
  const last = Date.now() + LOADING_MS;
  const ask = async (until: number): Promise<string[]> => {
    const found = await strangers(session);
    if (found.length === 0 || Date.now() > until) return found;
    await page.waitForTimeout(50);
    return ask((await isLoading(page)) ? Math.min(last, Date.now() + REDRAW_MS) : until);
  };
  try {
    const found = await ask(Date.now() + REDRAW_MS);
    if (found.length > 0)
      throw new Error(`端末の書体で描かれた字がある（font-family を見る）:\n${found.join('\n')}`);
  } finally {
    await session.detach();
  }
}
