/** The small changes that are typed into a line of the HTML: a text, or an attribute. */
import type { createEdits } from './edits';
import { morphAttributes, type Undo, writeText } from './morph';
import { childrenOf, wordsOf } from './tree';

/** An attribute as HTML would have it, also with a name that `setAttribute()` turns down, such as `@click`. */
function attributeOf(name: string, value: string): Attr | undefined {
  const template = document.createElement('template');
  template.innerHTML = `<i ${name}></i>`;
  const el = template.content.firstElementChild;
  const [attr] = el?.attributes ?? [];
  if (attr?.name.toLowerCase() !== name.toLowerCase()) return undefined;
  el?.removeAttributeNode(attr);
  attr.value = value;
  return attr;
}

const copyOf = (attr: Attr, value = attr.value): Attr[] => {
  const copy = attr.cloneNode();
  if (!(copy instanceof Attr)) return [];
  copy.value = value;
  return [copy];
};

export type AttrChange = { name: string; value?: string | undefined; was?: string };

/** What `el` has after the change. */
function attributesAfter(el: Element, { name, value, was }: AttrChange): Attr[] {
  const now = [...el.attributes];
  if (value === undefined) return now.filter((attr) => attr.name !== name);
  const at = was ?? name;
  if (at === name && el.hasAttribute(name))
    return now.flatMap((attr) => (attr.name === name ? copyOf(attr, value) : [attr]));
  const added = attributeOf(name, value);
  if (added === undefined) return now;
  // Two of one name cannot stand on an element: the later one is the one that was typed
  const rest = now.filter((attr) => attr.name !== added.name || attr.name === at);
  return rest.some((attr) => attr.name === at)
    ? rest.map((attr) => (attr.name === at ? added : attr))
    : [...rest, added];
}

export function createLineEdits(edits: ReturnType<typeof createEdits>) {
  /** The texts as they were. The line shows them without the breaks and the indent of the source. */
  const firsts = new WeakMap<Node, { data: string; words: string }>();

  const write = (node: Text, text: string): Undo[] => {
    const first = firsts.get(node) ?? { data: node.data, words: wordsOf(node) };
    firsts.set(node, first);
    const { data, words } = first;
    if (text === words) return writeText(node, data);
    const [before = ''] = /^\s*/u.exec(data) ?? [];
    const [after = ''] = /\s*$/u.exec(data) ?? [];
    return writeText(node, `${before}${text}${after}`);
  };

  return {
    /** `node`: a text, or an element with only a text in it. */
    setText: (el: Element, node: Node, text: string): void => {
      const words = node instanceof Text ? node : childrenOf(el).find((one) => one instanceof Text);
      if (words instanceof Text) edits.changeIn(el, () => write(words, text));
    },
    setAttr: (el: Element, change: AttrChange): void => {
      edits.changeIn(el, () => morphAttributes(el, attributesAfter(el, change)));
    },
  };
}
