/** The tree of a screen, and the changes the panel makes to it. Every change returns a new tree. */
import type { LayoutName } from './layouts';

export type Props = Record<string, unknown>;

export type ScreenNode = {
  /** Only while the screen is open: the file has none. */
  id: string;
  part: { layout: LayoutName } | { story: string };
  /** What differs from the args of the story, or from the defaults of the layout. */
  props: Props;
  children: ScreenNode[];
};

/** A place among the children of a node, counted before anything is taken out of it. */
export type Place = { parent: string; index: number };

export function walk(tree: ScreenNode): ScreenNode[] {
  return [tree, ...tree.children.flatMap((child) => walk(child))];
}

export const find = (tree: ScreenNode, id: string): ScreenNode | undefined =>
  walk(tree).find((node) => node.id === id);

export function placeOf(tree: ScreenNode, id: string): Place | undefined {
  const placeIn = ({ children }: ScreenNode): number => children.findIndex((c) => c.id === id);
  const parent = walk(tree).find((node) => placeIn(node) !== -1);
  return parent && { parent: parent.id, index: placeIn(parent) };
}

function edit(
  tree: ScreenNode,
  id: string,
  change: (node: ScreenNode) => Partial<ScreenNode>,
): ScreenNode {
  if (tree.id === id) return { ...tree, ...change(tree) };
  return { ...tree, children: tree.children.map((child) => edit(child, id, change)) };
}

export function insert(tree: ScreenNode, node: ScreenNode, { parent, index }: Place): ScreenNode {
  return edit(tree, parent, ({ children }) => ({ children: children.toSpliced(index, 0, node) }));
}

/** The root stays: a screen always has one. */
export function remove(tree: ScreenNode, id: string): ScreenNode {
  const place = placeOf(tree, id);
  if (place === undefined) return tree;
  return edit(tree, place.parent, ({ children }) => ({
    children: children.toSpliced(place.index, 1),
  }));
}

/** Nothing happens when the place is inside the node itself. */
export function move(tree: ScreenNode, id: string, to: Place): ScreenNode {
  const node = find(tree, id);
  const from = placeOf(tree, id);
  if (node === undefined || from === undefined || find(node, to.parent) !== undefined) return tree;
  const index = to.parent === from.parent && from.index < to.index ? to.index - 1 : to.index;
  return insert(remove(tree, id), node, { parent: to.parent, index });
}

/** `undefined` gives the prop the value of the story back. */
export function setProp(tree: ScreenNode, id: string, name: string, value: unknown): ScreenNode {
  return edit(tree, id, ({ props }) => {
    const { [name]: _, ...rest } = props;
    return { props: value === undefined ? rest : { ...props, [name]: value } };
  });
}

export type Step = 'down' | 'in' | 'out' | 'up';

/** Where a step with the buttons leads: `in` goes to the end of the part before it. */
export function stepPlace(
  tree: ScreenNode,
  id: string,
  step: Step,
  holds: (node: ScreenNode) => boolean,
): Place | undefined {
  const at = placeOf(tree, id);
  if (at === undefined) return undefined;
  const siblings = find(tree, at.parent)?.children ?? [];
  if (step === 'up') return at.index === 0 ? undefined : { ...at, index: at.index - 1 };
  if (step === 'down')
    return at.index === siblings.length - 1 ? undefined : { ...at, index: at.index + 2 };
  if (step === 'out') {
    const outer = placeOf(tree, at.parent);
    return outer && { ...outer, index: outer.index + 1 };
  }
  const before = siblings[at.index - 1];
  return before !== undefined && holds(before)
    ? { parent: before.id, index: before.children.length }
    : undefined;
}
