/** What a move is, and the data after it. Nothing here knows a page. */

/** A place in a list: how many of its other items are before. */
export type DragPlace = { list: string; index: number };

export type DragMove = {
  /** The items that move, in their order on the page. More than one where several are selected. */
  ids: string[];
  /** Where the item was that the user took. Undefined for one that is in no list. */
  from: DragPlace | undefined;
  /** `index` counts the items that stay: put the others in there. */
  to: DragPlace;
};

export type DragDrop = {
  ids: string[];
  from: DragPlace | undefined;
  /** The id of the `dropPlace`. */
  onto: string;
  /** Where in the place the top left corner of the item is, in px. For a canvas. */
  at: { x: number; y: number };
};

type One = { id: string };
type Move = Pick<DragMove, 'ids' | 'to'>;

const without = <T extends One>(items: readonly T[], ids: readonly string[]): T[] => {
  const taken = new Set(ids);
  return items.filter(({ id }) => !taken.has(id));
};
const put = <T>(items: readonly T[], index: number, more: readonly T[]): T[] => [
  ...items.slice(0, index),
  ...more,
  ...items.slice(index),
];
const inOrderOf = <T extends One>(ids: readonly string[], items: readonly T[]): T[] => {
  const known = new Map(items.map((item) => [item.id, item]));
  return ids.flatMap((id) => known.get(id) ?? []);
};

/** One list after a move. */
export const moveItems = <T extends One>(items: readonly T[], { ids, to }: Move): T[] =>
  put(without(items, ids), to.index, inOrderOf(ids, items));

/** Several lists after a move, by their ids. */
export function moveBetween<T extends One, K extends string>(
  lists: Readonly<Record<K, readonly T[]>>,
  { ids, to }: Move,
): Record<K, T[]> {
  const entries = Object.entries<readonly T[]>(lists);
  const isKnown = Object.hasOwn(lists, to.list);
  const taken = inOrderOf(
    ids,
    entries.flatMap(([, items]) => items),
  );
  const after = Object.fromEntries(
    entries.map(([id, items]) => {
      if (!isKnown) return [id, [...items]];
      const rest = without(items, ids);
      return [id, id === to.list ? put(rest, to.index, taken) : rest];
    }),
  );
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the keys are those of `lists`
  return after as Record<K, T[]>;
}

type Node<T> = { id: string; children?: readonly T[] };

const allOf = <T extends Node<T>>(nodes: readonly T[]): T[] =>
  nodes.flatMap((node) => [node, ...allOf(node.children ?? [])]);

/**
 * A tree after a move, where the list of the children of a node has the id of the node, or after a
 * drop onto a node, which takes what comes as its last children. Any other list is the top.
 */
export function moveInTree<T extends Node<T>>(
  tree: readonly T[],
  move: Move | Pick<DragDrop, 'ids' | 'onto'>,
): T[] {
  const { ids } = move;
  const to = 'to' in move ? move.to : { list: move.onto, index: Infinity };
  const nodes = allOf(tree);
  const named = inOrderOf(ids, nodes);
  const below = new Set(named.flatMap(({ children = [] }) => allOf(children).map(({ id }) => id)));
  // What is in one that moves goes along in it, and not once more beside it
  const taken = named.filter(({ id }) => !below.has(id));
  const inTaken = new Set([...taken.map(({ id }) => id), ...below]);
  // Nothing goes into itself
  if (inTaken.has(to.list)) return [...tree];
  const isTop = !nodes.some(({ id }) => id === to.list);
  const cut = (list: readonly T[]): T[] =>
    // oxlint-disable-next-line oxc/no-map-spread -- the tree of the app stays as it is
    without(list, ids).map((node) => {
      const children = node.children === undefined ? undefined : cut(node.children);
      if (node.id === to.list) return { ...node, children: put(children ?? [], to.index, taken) };
      return children === undefined ? node : { ...node, children };
    });
  const rest = cut(tree);
  return isTop ? put(rest, to.index, taken) : rest;
}
