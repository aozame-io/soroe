/** What a key does in a tree, as the ARIA Authoring Practices describe it. */
import type { IconRef } from '../../src/icons';
import { LIST_MOVES, moved } from './listNav';

export type TreeItem = {
  id: string;
  title: string;
  icon?: IconRef;
  /** What is in it. An empty list is a folder with nothing in it. */
  children?: readonly TreeItem[];
};

/** An item that shows, the one it is in, and its place among those beside it. */
type Shown = {
  id: string;
  title: string;
  item: TreeItem;
  parent: string | undefined;
  /** From 1. */
  level: number;
  place: number;
  count: number;
};

/** The items that show, from top to bottom. */
export function shownItems(
  items: readonly TreeItem[],
  expanded: readonly string[],
  parent?: string,
  level = 1,
): Shown[] {
  return items.flatMap((item, i) => {
    const { id, title, children = [] } = item;
    const own = expanded.includes(id) ? shownItems(children, expanded, id, level + 1) : [];
    return [{ id, title, item, parent, level, place: i + 1, count: items.length }, ...own];
  });
}

export type TreeMove = { goTo?: string | undefined; open?: string; close?: string };

/** Opens and closes with the arrows to the sides, or goes in and out. The others go through the list. */
export function treeMove(
  key: string,
  at: string,
  shown: readonly Shown[],
  expanded: readonly string[],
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
  const isOpen = expanded.includes(at) && own.item.children !== undefined;
  if (key === 'ArrowRight') {
    if (own.item.children === undefined) return {};
    return isOpen ? { goTo: own.item.children[0]?.id } : { open: at };
  }
  if (key === 'ArrowLeft') return isOpen ? { close: at } : { goTo: own.parent };
  return undefined;
}
