/**
 * What the sidebar is drawn from. Opening a branch or selecting a story changes none of it, so it
 * is made again only when the index, the filters, the statuses or the text of the filter changed. The same
 * objects mean the same data (./sidebar.tsx then keeps the rows).
 */
import type { Globals, StoryIndex } from '../../../shared/types';
import { getConfig } from '../registry';
import { sidebarIndex, unfilteredIndex } from '../search/tagFilter';
import { state } from '../state';
import { internal_fullStatusStore as fullStatusStore } from '../statusApi';
import { rootRules } from './refs';
import { treeStatuses, type RowStatus } from './sidebarStatus';
import { buildTree, filterComponents, type TreeNode } from './sidebarTree';

export type SidebarData = {
  /** The entries the tree is made of. */
  index: StoryIndex;
  tree: TreeNode[];
  statuses: Map<string, RowStatus>;
  matches: Set<string> | null;
  /** What the project's own labels may read (its language): the rows are drawn again when it changes. */
  labelGlobals: Globals | undefined;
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
  ): Omit<SidebarData, 'matches' | 'labelGlobals'> => {
    const index = sidebarIndex();
    const tree = buildTree(index, unfilteredIndex(), rootRules());
    return { index, tree, statuses: treeStatuses(tree, all) };
  },
);
const matchesOf = keepLast(filterComponents);

export function sidebarData(): SidebarData {
  const { tagFilters, statusFilters, testFilters } = state;
  const filters = JSON.stringify([tagFilters, statusFilters, [...testFilters]]);
  const { index, tree, statuses } = treeData(
    state.index,
    filters,
    fullStatusStore.getAll(),
    getConfig().sidebar?.showRoots,
  );
  const labelGlobals = getConfig().sidebar?.renderLabel === undefined ? undefined : state.globals;
  return { index, tree, statuses, matches: matchesOf(index, state.query), labelGlobals };
}
