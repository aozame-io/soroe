/**
 * A drawing as values: what an SVG element is, before there is one. The same marks are put on the
 * screen (`paint`) and written into a file (`svgText`). A mark is never changed, so one that is the same object as last time
 * is not looked into again: moving one thing among a thousand touches one element.
 */
export type Mark = {
  readonly tag: string;
  readonly attrs: Readonly<Record<string, string | number | undefined>>;
  readonly children: readonly (Mark | string)[];
  /** Tells marks of one parent apart, so that an element follows its mark to another place. */
  readonly key?: string | undefined;
};

export const mark = (
  tag: string,
  attrs: Mark['attrs'],
  children: Mark['children'] = [],
  key?: string,
): Mark => ({ tag, attrs, children, key });

/** Short enough to read, exact enough to draw. */
export const tidy = (value: number): number => Math.round(value * 100) / 100 + 0;

const shown = (value: string | number): string =>
  String(typeof value === 'number' ? tidy(value) : value);

const ESCAPES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  '\n': '&#10;',
  '\t': '&#9;',
  '\r': '&#13;',
};
const escaped = (text: string): string =>
  text.replaceAll(/[&<>"\n\r\t]/gu, (char) => ESCAPES[char] ?? char);

/** The marks as the text of an SVG file. */
export function svgText(of: Mark | string): string {
  if (typeof of === 'string') return escaped(of);
  const attrs = Object.entries(of.attrs)
    .flatMap(([name, value]) =>
      value === undefined ? [] : [` ${name}="${escaped(shown(value))}"`],
    )
    .join('');
  const inside = of.children.map(svgText).join('');
  return inside === '' ? `<${of.tag}${attrs}/>` : `<${of.tag}${attrs}>${inside}</${of.tag}>`;
}

const SVG = 'http://www.w3.org/2000/svg';
const drawnAs = new WeakMap<Node, Mark | string>();

function make(of: Mark | string, page: Document): ChildNode {
  const node = typeof of === 'string' ? page.createTextNode(of) : page.createElementNS(SVG, of.tag);
  if (typeof of === 'string') drawnAs.set(node, of);
  else paint(node, of);
  return node;
}

/** Whether the element can become the mark, in place of a new one. */
const fits = (node: Node, of: Mark | string): boolean => {
  const before = drawnAs.get(node);
  if (before === undefined || typeof before === 'string' || typeof of === 'string') return false;
  return before.tag === of.tag && before.key === of.key;
};

function setAttrs(element: Element, before: Mark['attrs'], after: Mark['attrs']): void {
  for (const name of Object.keys(before))
    if (after[name] === undefined) element.removeAttribute(name);
  for (const [name, value] of Object.entries(after))
    if (value !== undefined && value !== before[name]) element.setAttribute(name, shown(value));
}

/** Makes the element look like the mark, changing only what differs from the mark it had. */
export function paint(element: Node, of: Mark): void {
  if (!(element instanceof Element)) return;
  const before = drawnAs.get(element);
  if (before === of) return;
  setAttrs(element, typeof before === 'object' ? before.attrs : {}, of.attrs);
  drawnAs.set(element, of);
  if (typeof before === 'object' && before.children === of.children) return;
  const keyed = new Map<string, ChildNode>();
  for (const node of element.childNodes) {
    const was = drawnAs.get(node);
    if (typeof was === 'object' && was.key !== undefined) keyed.set(was.key, node);
  }
  let at: ChildNode | null = element.firstChild;
  for (const child of of.children) {
    const key = typeof child === 'string' ? undefined : child.key;
    const known = key === undefined ? at : keyed.get(key);
    const reuses = known !== null && known !== undefined && fits(known, child);
    const node = reuses ? known : make(child, element.ownerDocument);
    if (reuses && typeof child !== 'string') paint(node, child);
    if (node === at) at = at.nextSibling;
    else if (at === null) element.append(node);
    else at.before(node);
  }
  while (at !== null) {
    const next: ChildNode | null = at.nextSibling;
    at.remove();
    at = next;
  }
}
