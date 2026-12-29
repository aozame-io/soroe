/** 撮る画面の書体を調べるときの、字の見分け方（webFonts.ts が使う）。 */

/** これより前は英字と記号。Geist で出す */
const FIRST = 0x6_00;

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

type DomNode = {
  nodeId: number;
  nodeType: number;
  nodeValue: string;
  children?: DomNode[];
  shadowRoots?: DomNode[];
  contentDocument?: DomNode;
};
/** 画面に書いてある文字と、それを書いた要素（書体を決めている所） */
export type Written = { nodeId: number; parentId: number; text: string };

const TEXT = 3;
/** 端末の書体で出てはいけない字 */
const OURS = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Arabic}]/gu;
/** 英数字。ウェブフォントを指定した所でだけ、端末の書体で出てはいけない */
const LATIN = /[\p{Script=Latin}\d]/gu;

/** 日本語・中国語・アラビア語か、英数字のある文字を、枠と shadow root の中まで探す */
export function writtenIn(node: DomNode): Written[] {
  return [
    ...(node.children ?? []),
    ...(node.shadowRoots ?? []),
    ...(node.contentDocument === undefined ? [] : [node.contentDocument]),
  ].flatMap((child) => {
    if (child.nodeType !== TEXT) return writtenIn(child);
    const text = child.nodeValue;
    return others(text) < lengthOf(text) || symbols(text) < lengthOf(text)
      ? [{ nodeId: child.nodeId, parentId: node.nodeId, text }]
      : [];
  });
}

/** 続いた空白は 1 つ。Chrome は空白も 1 字と数える */
const collapse = (text: string): string => text.replaceAll(/\s+/gu, ' ');
const lengthOf = (text: string): number => collapse(text).length;

/** 空白をそのまま出す所（`white-space: pre` など）で、`collapse` より多い字の数 */
export const extraSpaces = (text: string): number => text.length - lengthOf(text);

/** 端末の書体で出てもよい字の数。英数字、記号、空白 */
export const others = (text: string): number => collapse(text).replaceAll(OURS, '').length;

/** ウェブフォントを指定した所で、端末の書体で出てもよい字の数。矢印のように、その書体に無いことがある記号と、空白だけ */
export const symbols = (text: string): number =>
  collapse(text).replaceAll(OURS, '').replaceAll(LATIN, '').length;

/** `font-family` の並びの先頭（引用符なし） */
export const firstFamily = (families: string): string =>
  (families.split(',')[0] ?? '').trim().replaceAll(/^["']|["']$/gu, '');
