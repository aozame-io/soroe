/** The HTML of the story as lines that open and close. */
import type { HtmlNode } from '../shared';

/** Long values, such as a picture in a `data:` URL, are cut. The whole is there to edit. */
const MAX = 120;
const OPEN_LEVELS = 4;

const cut = (text: string): string => (text.length > MAX ? `${text.slice(0, MAX)}…` : text);
const wordsOf = (node: Node): string => cut((node.nodeValue ?? '').replaceAll(/\s+/gu, ' ').trim());

const NOT_SHOWN = new Set(['SCRIPT', 'STYLE', 'LINK', 'TEMPLATE']);
const OF_THE_PAGE = new Set(['docs-root', 'error-display']);

const isOurs = (el: Element): boolean =>
  el.getAttributeNames().some((name) => name.startsWith('data-soroe')) &&
  el.id !== 'storybook-root';

/** The story, and what it put on the page next to it, such as a dialog. */
const topNodes = (): Element[] =>
  [...document.body.children].filter(
    (el) => !NOT_SHOWN.has(el.tagName) && !OF_THE_PAGE.has(el.id) && !isOurs(el),
  );

const childrenOf = (el: Element): Node[] =>
  [...(el.shadowRoot?.childNodes ?? []), ...el.childNodes].filter(
    (node) => node instanceof Element || (node instanceof Text && node.data.trim() !== ''),
  );

export type TreeState = {
  idOf: (node: Node) => string;
  /** What the reader opened or closed. */
  turned: ReadonlyMap<Node, boolean>;
  /** These are open whatever else is said: the way to the chosen element. */
  way: ReadonlySet<Node>;
};

export function treeOf(state: TreeState): { nodes: HtmlNode[]; expanded: string[] } {
  const expanded: string[] = [];
  const lineOf = (node: Node, level: number): HtmlNode => {
    const id = state.idOf(node);
    if (!(node instanceof Element)) {
      const text = wordsOf(node);
      return { id, title: text, attrs: [], text };
    }
    const inside = childrenOf(node);
    const attrs = [...node.attributes].map(({ name, value }): [string, string] => [
      name,
      cut(value),
    ]);
    const tag = node.localName;
    const written = attrs.map(([name, value]) =>
      value === '' ? ` ${name}` : ` ${name}="${value}"`,
    );
    const [only] = inside;
    const text = inside.length === 1 && only instanceof Text ? wordsOf(only) : undefined;
    const line = { id, tag, attrs, title: `<${tag}${written.join('')}>${text ?? ''}` };
    if (text !== undefined || inside.length === 0) return { ...line, text };
    const isOpen = state.way.has(node) || (state.turned.get(node) ?? level < OPEN_LEVELS);
    if (isOpen) expanded.push(id);
    return { ...line, children: isOpen ? inside.map((n) => lineOf(n, level + 1)) : [] };
  };
  return { nodes: topNodes().map((el) => lineOf(el, 0)), expanded };
}
