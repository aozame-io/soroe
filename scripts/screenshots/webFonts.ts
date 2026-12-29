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
import {
  extraSpaces,
  firstFamily,
  others,
  symbols,
  withoutLatin,
  writtenIn,
  type Written,
} from './fontText';
import type { Locale } from './ui';

const cssOf = (name: string, from: string): string =>
  fileURLToPath(import.meta.resolve(`@fontsource-variable/${name}/index.css`, from));
const SITE = new URL('../../site/package.json', import.meta.url).href;
const SOURCES = {
  ja: cssOf('noto-sans-jp', SITE),
  zh: cssOf('noto-sans-sc', import.meta.url),
  ar: cssOf('noto-sans-arabic', import.meta.url),
  serif: cssOf('noto-serif-jp', import.meta.url),
  // Soroe の画面の英字（Geist）
  geist: fileURLToPath(new URL('../../vendor/ui/fonts.css', import.meta.url)),
};
type Script = keyof typeof SOURCES;

const isScript = (name: string): name is Script => Object.hasOwn(SOURCES, name);

/** 後に足した書体ほど先に使われる。日本語と中国語の両方にある字は、画面の言語の字形で出す */
const ORDER: Record<Locale, Script[]> = {
  en: ['serif', 'geist', 'ar', 'zh', 'ja'],
  ja: ['serif', 'geist', 'ar', 'zh', 'ja'],
  zh: ['serif', 'geist', 'ar', 'ja', 'zh'],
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

const familiesOf = (script: Script, file: string): string[] => {
  if (script === 'serif') return SERIF_FAMILIES;
  // 札の英字。ほかの所の Geist は、画面の CSS が自分で読む
  if (script === 'geist') return [file.includes('mono') ? 'ui-monospace' : 'ui-sans-serif'];
  return FAMILIES;
};
/** 英字も受け持つもの。ほかは、英字を画面の書体に任せる */
const WITH_LATIN: ReadonlySet<Script> = new Set(['serif', 'geist']);

type Face = { script: Script; file: string; range: string; families: string[] };

async function facesOf(script: Script): Promise<Face[]> {
  const css = await Bun.file(SOURCES[script]).text();
  return pieces(css)
    .map(({ file: url, range }) => {
      const file = url.replaceAll('"', '');
      return {
        script,
        file,
        range: WITH_LATIN.has(script) ? range : withoutLatin(range),
        families: familiesOf(script, file),
      };
    })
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

/** Soroe の画面とショーケースの、英字の書体。`@font-face` ごと抜けても気づけるように、名前で持つ */
const LATIN_FAMILIES = ['Soroe Sans', 'Soroe Mono', 'Najimu Sans', 'Najimu Mono'];

/** 英字を受け持つウェブフォントの名前。読み込みに失敗したものも入る */
async function latinFamilies(page: Page): Promise<Set<string>> {
  const found = await Promise.all(
    page.frames().map(async (frame) => {
      try {
        return await frame.evaluate(() =>
          [...document.fonts]
            // 範囲を書いていないか、基本の英字から始まるもの
            .filter(({ unicodeRange }) => /^U\+(?:0|20)-/iu.test(unicodeRange))
            .map(({ family }) => family.replaceAll(/^["']|["']$/gu, '')),
        );
      } catch {
        // 調べている間に消えた枠は数えない
        return [];
      }
    }),
  );
  return new Set([...LATIN_FAMILIES, ...found.flat()]);
}

async function strangers(page: Page, session: CDPSession): Promise<string[]> {
  await session.send('DOM.enable');
  await session.send('CSS.enable');
  const { root } = await session.send('DOM.getDocument', { depth: -1, pierce: true });
  const latin = await latinFamilies(page);
  /** 書いた要素の CSS も見て、`glyphs` 字が端末の書体で出てよいか */
  const isWrong = async (glyphs: number, { parentId, text }: Written): Promise<boolean> => {
    if (glyphs <= symbols(text)) return false;
    const { computedStyle } = await session.send('CSS.getComputedStyleForNode', {
      nodeId: parentId,
    });
    const styleOf = (property: string): string =>
      computedStyle.find(({ name }) => name === property)?.value ?? '';
    const spaces = styleOf('white-space-collapse') === 'collapse' ? 0 : extraSpaces(text);
    const allowed = latin.has(firstFamily(styleOf('font-family'))) ? symbols(text) : others(text);
    return glyphs > allowed + spaces;
  };
  const found = await Promise.all(
    writtenIn(root).map(async (written) => {
      try {
        const { fonts } = await session.send('CSS.getPlatformFontsForNode', {
          nodeId: written.nodeId,
        });
        const local = fonts.filter(({ isCustomFont }) => !isCustomFont);
        const glyphs = local.reduce((sum, { glyphCount }) => sum + glyphCount, 0);
        return (await isWrong(glyphs, written))
          ? [
              `「${written.text.trim().slice(0, 30)}」が ${local.map((f) => f.familyName).join('・')}`,
            ]
          : [];
      } catch {
        // 調べている間に描き直された要素は、もう無い
        return [];
      }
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
 * いま見えている日本語・中国語・アラビア語に、端末の書体で描かれたものがあれば止める。英数字は、ウェブフォントを
 * 指定した所（`font-family` の先頭）だけを見る。`system-ui` で出すと決めている例があるため。
 * 読み込み中の書体は、端末の書体として答えが返るので、出そろうまで聞き直す
 */
export async function checkFonts(page: Page): Promise<void> {
  const session = await page.context().newCDPSession(page);
  const last = Date.now() + LOADING_MS;
  const ask = async (until: number): Promise<string[]> => {
    const found = await strangers(page, session);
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
