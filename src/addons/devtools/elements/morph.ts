/**
 * Turns nodes on the page into what was typed. Nodes that are still there stay the same objects, so that
 * React and the others, and the listeners on them, go on working. Every step can be taken back.
 */
export type Undo = () => void;

const isAlike = (a: Node, b: Node): boolean =>
  a.nodeType === b.nodeType &&
  a.nodeName === b.nodeName &&
  (!(a instanceof Element) || a.namespaceURI === (b instanceof Element ? b.namespaceURI : null));

const isSame = (a: Attr | undefined, b: Attr | undefined): boolean =>
  a?.name === b?.name && a?.value === b?.value;

/** Attribute by attribute, so that a picture whose `alt` changed is not loaded again. */
function writeAttributes(el: Element, wanted: readonly Attr[]): void {
  const names = new Set(wanted.map(({ name }) => name));
  [...el.attributes]
    .filter(({ name }) => !names.has(name))
    .forEach((attr) => {
      el.removeAttributeNode(attr);
    });
  // Nodes, because `setAttribute()` turns down names that HTML can have, such as `@click`
  const write = (attr: Attr): void => {
    const copy = attr.cloneNode();
    if (copy instanceof Attr) el.setAttributeNode(copy);
  };
  wanted
    .filter((attr) => !isSame(el.attributes.getNamedItem(attr.name) ?? undefined, attr))
    .forEach(write);
  // In their order too: what was undone has to read as it did before
  const now = [...el.attributes];
  const at = wanted.findIndex((attr, i) => !isSame(now[i], attr));
  if (at === -1) return;
  now.slice(at).forEach((attr) => {
    el.removeAttributeNode(attr);
  });
  wanted.slice(at).forEach(write);
}

const named = (list: readonly Attr[], name: string): Attr | undefined =>
  list.find((attr) => attr.name === name);

/** Those of `before`, except where the framework wrote another value after `written`: that one is newer. */
function attributesBack(el: Element, before: readonly Attr[], written: readonly Attr[]): Attr[] {
  const now = [...el.attributes];
  const names = new Set([...before, ...now].map(({ name }) => name));
  return [...names].flatMap((name) => {
    const current = named(now, name);
    const isOurs = current?.value === named(written, name)?.value;
    return (isOurs ? named(before, name) : current) ?? [];
  });
}

/** Gives `from` the attributes `wanted`, in their order. */
export function morphAttributes(from: Element, wanted: readonly Attr[]): Undo[] {
  const before = [...from.attributes].flatMap((attr) => {
    const copy = attr.cloneNode();
    return copy instanceof Attr ? [copy] : [];
  });
  if (before.length === wanted.length && before.every((attr, i) => isSame(attr, wanted[i])))
    return [];
  writeAttributes(from, wanted);
  return [() => writeAttributes(from, attributesBack(from, before, wanted))];
}

function takeOut(node: ChildNode): Undo {
  const { parentNode, nextSibling } = node;
  node.remove();
  return () => {
    // oxlint-disable-next-line unicorn/prefer-modern-dom-apis -- without a next sibling it goes to the end
    parentNode?.insertBefore(node, nextSibling?.parentNode === parentNode ? nextSibling : null);
  };
}

function putIn(parent: ParentNode & Node, node: ChildNode, before: Node | null): Undo {
  // oxlint-disable-next-line unicorn/prefer-modern-dom-apis -- `before` can be null: the end
  parent.insertBefore(node, before);
  return () => node.remove();
}

export function writeText(node: Node, text: string | null): Undo[] {
  const before = node.nodeValue;
  if (before === text) return [];
  node.nodeValue = text;
  return [
    () => {
      // The framework may have written another text since, which is newer
      if (node.nodeValue === text) node.nodeValue = before;
    },
  ];
}

function morphNode(from: ChildNode, to: ChildNode): Undo[] {
  if (!(from instanceof Element) || !(to instanceof Element)) return writeText(from, to.nodeValue);
  return [
    ...morphAttributes(from, [...to.attributes]),
    ...morphNodes(from, [...from.childNodes], [...to.childNodes], null),
  ];
}

/** How many nodes the lists have in common, from their start. */
function sameAtStart(from: readonly Node[], to: readonly Node[]): number {
  const at = from.findIndex((node, i) => to[i]?.isEqualNode(node) !== true);
  return at === -1 ? from.length : at;
}

/** Turns `from`, children of `parent` that stand before `end`, into `to`. */
export function morphNodes(
  parent: ParentNode & Node,
  from: readonly ChildNode[],
  to: readonly ChildNode[],
  end: Node | null,
): Undo[] {
  // What did not change at both ends is left alone: a new first item does not rewrite the whole list
  const start = sameAtStart(from, to);
  const tail = sameAtStart(from.slice(start).toReversed(), to.slice(start).toReversed());
  const old = from.slice(start, from.length - tail);
  const wanted = to.slice(start, to.length - tail);
  const after = from[from.length - tail] ?? end;
  const undo = wanted.flatMap((node, i) => {
    const current = old[i];
    if (current === undefined) return [putIn(parent, node, after)];
    if (isAlike(current, node)) return morphNode(current, node);
    const put = putIn(parent, node, current);
    return [put, takeOut(current)];
  });
  return [...undo, ...old.slice(wanted.length).map(takeOut)];
}

/** What `html` says at the place of `el`: `<tr>` stays one inside of a table, and `<path>` in a picture. */
export function parseAt(el: Element, html: string): ChildNode[] {
  const range = document.createRange();
  range.selectNode(el);
  const nodes = [...range.createContextualFragment(html.trim()).childNodes];
  return nodes;
}
