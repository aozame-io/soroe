/** What a key does in a tree, as the ARIA Authoring Practices describe it. */
import type { ReactNode } from '#jsx';

import type { IconLike } from './icon';
import { LIST_MOVES, moved } from './listNav';

export type TreeItem = {
  id: string;
  title: string;
  icon?: IconLike;
  /** What is in it. An empty list is a folder with nothing in it. */
  children?: readonly TreeItem[];
  /**
   * What is in it is on its way: `true`, or the words to say it with. It shows inside while the item
   * is open, after the `children` that are there. Give an item that was never opened `children: []`.
   */
  loading?: boolean | string | undefined;
  /** What is in it could not be fetched: the sentence for the user. It counts before `loading`. */
  error?: ReactNode;
};

/** An item that shows, the one it is in, and its place among those beside it. */
export type Shown<T extends TreeItem = TreeItem> = {
  id: string;
  title: string;
  item: T;
  parent: string | undefined;
  /** From 1. */
  level: number;
  place: number;
  count: number;
  /** Not the `item` itself, but the row in it that says why its content did not come. */
  failed?: true;
};

/** The id of the row that says why the content of an item did not come. */
const failedIn = (id: string): string => `failed:${id}`;

/** The items that show, from top to bottom. An open one that `hasFailed` has one more row in it. */
export function shownItems<T extends TreeItem>(
  items: readonly T[],
  expanded: ReadonlySet<string>,
  hasFailed: (item: T) => boolean = () => false,
): Shown<T>[] {
  const out: Shown<T>[] = [];
  const walk = (
    list: readonly T[],
    parent: string | undefined,
    level: number,
    count: number,
  ): void => {
    for (const [i, item] of list.entries()) {
      const { id, title, children } = item;
      out.push({ id, title, item, parent, level, place: i + 1, count });
      if (children === undefined || !expanded.has(id)) continue;
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 中にあるものも同じ種類。TypeScript では書けない
      const inside = children as readonly T[];
      const isFailed = hasFailed(item);
      const all = inside.length + (isFailed ? 1 : 0);
      walk(inside, id, level + 1, all);
      if (!isFailed) continue;
      const at = { parent: id, level: level + 1, place: all, count: all };
      out.push({ id: failedIn(id), title: '', item, ...at, failed: true });
    }
  };
  walk(items, undefined, 1, items.length);
  return out;
}

export type TreeMove = { goTo?: string | undefined; open?: string; close?: string };

/** Opens and closes with the arrows to the sides, or goes in and out. The others go through the list. */
export function treeMove(
  key: string,
  at: string,
  shown: readonly Shown[],
  expanded: ReadonlySet<string>,
  canClose: boolean,
): TreeMove | undefined {
  const move = LIST_MOVES[key];
  if (move !== undefined) {
    // A tree has a top and a bottom: it does not go round
    const isEnd = (move === 'next' ? shown.at(-1) : shown[0])?.id === at;
    return isEnd && (move === 'next' || move === 'previous')
      ? {}
      : { goTo: moved(shown, at, move) };
  }
  const own = shown.find(({ id }) => id === at);
  if (own === undefined) return undefined;
  const isOpen = expanded.has(at) && own.item.children !== undefined;
  if (key === 'ArrowRight') {
    if (own.item.children === undefined || own.failed === true) return {};
    return isOpen ? { goTo: shown.find(({ parent }) => parent === at)?.id } : { open: at };
  }
  if (key === 'ArrowLeft') return isOpen && canClose ? { close: at } : { goTo: own.parent };
  return undefined;
}
