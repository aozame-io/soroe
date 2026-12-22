/**
 * What the sidebar is drawn from. Opening a branch or selecting a story changes none of it, so it
 * is made again only when the index, the filters, the statuses or the search text changed. The same
 * objects mean the same data (./sidebarDraw.ts then keeps the rows).
 */
import type { StoryIndex } from '../../types';
import { rootRules } from './refs';
import { getConfig } from './registry';
import { treeStatuses, type RowStatus } from './sidebarStatus';
import { buildTree, filterEntries, type TreeNode } from './sidebarTree';
import { state } from './state';
import { internal_fullStatusStore as fullStatusStore } from './statusApi';
import { sidebarIndex, unfilteredIndex } from './tagFilter';

export type SidebarData = {
  /** The entries the tree is made of. */
  index: StoryIndex;
  tree: TreeNode[];
  statuses: Map<string, RowStatus>;
  matches: Set<string> | null;
};

/** Keeps the last result of `make` while its inputs are the same. */
function keepLast<I extends readonly unknown[], T>(make: (...from: I) => T): (...from: I) => T {
  let last: { from: I; made: T } | undefined;
  return (...from) => {
    if (last === undefined || !from.every((v, i) => Object.is(v, last?.from[i])))
      last = { from, made: make(...from) };
    return last.made;
  };
}

// The inputs `sidebarIndex` reads from the state are passed only to notice that they changed.
const treeData = keepLast(
  (
    _index: StoryIndex,
    _filters: string,
    all: ReturnType<typeof fullStatusStore.getAll>,
    _showRoots: boolean | undefined,
  ): Omit<SidebarData, 'matches'> => {
    const index = sidebarIndex();
    const tree = buildTree(index, unfilteredIndex(), rootRules());
    return { index, tree, statuses: treeStatuses(tree, all) };
  },
);
const matchesOf = keepLast(filterEntries);

export function sidebarData(): SidebarData {
  const { tagFilters, statusFilters, testFilters } = state;
  const filters = JSON.stringify([tagFilters, statusFilters, [...testFilters]]);
  const { index, tree, statuses } = treeData(
    state.index,
    filters,
    fullStatusStore.getAll(),
    getConfig().sidebar?.showRoots,
  );
  return { index, tree, statuses, matches: matchesOf(index, state.query) };
}
