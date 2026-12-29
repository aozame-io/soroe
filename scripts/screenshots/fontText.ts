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
export const others = (text: string): number =>
  text.replaceAll(/\s+/gu, ' ').replaceAll(new RegExp(OURS, 'gu'), '').length;
