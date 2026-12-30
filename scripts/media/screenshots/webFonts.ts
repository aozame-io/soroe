/**
 * 撮る画面の書体。撮る端末に入っている書体に頼らず、ウェブフォントを読ませる。
 *
 * クラウドの環境には日本語の書体が無く、日本語が中国語の書体（WenQuanYi Zen Hei）で写っていたことがある。
 * 読ませる仕組みと、描かれた書体を調べる仕組みは @aozame/dev-tools/film。ここでは、どの書体をどの名前に割り当てるかを決める。
 */
import { filmFonts, type FilmFont, type FilmFonts } from '@aozame/dev-tools/film';
import type { BrowserContext, Page } from '@playwright/test';

import type { Locale } from './ui';

const SITE = new URL('../../../site/package.json', import.meta.url).href;
const cssOf = (name: string, from: string): string =>
  import.meta.resolve(`@fontsource-variable/${name}/index.css`, from);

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
/** 太さの範囲。ショーケースが自分で読む Noto Sans JP に合わせる。同じ名前の書体で違うと、片方の字が使われない */
const WEIGHT = '100 900';

/** 英字は、画面の書体に任せる */
const noto = (name: string, from: string): FilmFont => ({
  css: cssOf(name, from),
  as: FAMILIES,
  latin: false,
  weight: WEIGHT,
});
/** Soroe の画面の英字（Geist）。札にだけ割り当てる。ほかの所の Geist は、画面の CSS が自分で読む */
const geist = (family: string, as: string): FilmFont => ({
  css: new URL('../../../vendor/ui/fonts.css', import.meta.url).href,
  family,
  as: [as],
  weight: WEIGHT,
});

const JAPANESE = noto('noto-sans-jp', SITE);
const CHINESE = noto('noto-sans-sc', import.meta.url);
const COMMON: FilmFont[] = [
  // 明朝の見本（examples/themes/sumi）。英字も明朝で出す
  { css: cssOf('noto-serif-jp', import.meta.url), as: ['Hiragino Mincho ProN'] },
  geist('Soroe Sans', 'ui-sans-serif'),
  geist('Soroe Mono', 'ui-monospace'),
  noto('noto-sans-arabic', import.meta.url),
];
/** Soroe の画面とショーケースの、英字の書体。`@font-face` ごと抜けても気づけるように、名前で持つ */
const LATIN = ['Soroe Sans', 'Soroe Mono', 'Najimu Sans', 'Najimu Mono'];

const kept = new Map<Locale, Promise<FilmFonts>>();

/** 後に書いた書体ほど先に使われる。日本語と中国語の両方にある字は、画面の言語の字形で出す */
function fontsOf(locale: Locale): Promise<FilmFonts> {
  const found = kept.get(locale);
  if (found !== undefined) return found;
  const last = locale === 'zh' ? [JAPANESE, CHINESE] : [CHINESE, JAPANESE];
  const made = filmFonts([...COMMON, ...last], { latin: LATIN });
  kept.set(locale, made);
  return made;
}

/** `target` で開くどの画面でも、日本語・中国語・アラビア語をウェブフォントで出す。ページを開く前に呼ぶ */
export async function injectWebFonts(target: BrowserContext | Page, locale: Locale): Promise<void> {
  const { into } = await fontsOf(locale);
  await into(target);
}

/**
 * いま見えている字に、端末の書体で描かれたものがあれば止める。英数字は、ウェブフォントを指定した所
 * （`font-family` の先頭）だけを見る。`system-ui` で出すと決めている例があるため。調べ方は、どの言語の画面でも同じ
 */
export async function checkFonts(page: Page): Promise<void> {
  const { check } = await fontsOf('ja');
  await check(page);
}
