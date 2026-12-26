/** What a key does in a tree, as the ARIA Authoring Practices describe it. */
import type { IconLike } from './icon';
import { LIST_MOVES, moved } from './listNav';

export type TreeItem = {
  id: string;
  title: string;
  icon?: IconLike;
  /** What is in it. An empty list is a folder with nothing in it. */
  children?: readonly TreeItem[];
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
};

/** The items that show, from top to bottom. */
export function shownItems<T extends TreeItem>(
  items: readonly T[],
  expanded: ReadonlySet<string>,
): Shown<T>[] {
  const out: Shown<T>[] = [];
  const walk = (
    list: readonly T[],
    parent: string | undefined,
    level: number,
    count: number,
  ): void => {
    list.forEach((item, i) => {
      const { id, title, children } = item;
      out.push({ id, title, item, parent, level, place: i + 1, count });
      if (children === undefined || !expanded.has(id)) return;
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 中にあるものも同じ種類。TypeScript では書けない
      const inside = children as readonly T[];
      walk(inside, id, level + 1, inside.length);
    });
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
    if (own.item.children === undefined) return {};
    return isOpen ? { goTo: shown.find(({ parent }) => parent === at)?.id } : { open: at };
  }
  if (key === 'ArrowLeft') return isOpen && canClose ? { close: at } : { goTo: own.parent };
  return undefined;
}
