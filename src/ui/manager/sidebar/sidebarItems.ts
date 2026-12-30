/** The sidebar's entries as the items of a `Tree`, and which of them are open. */
import type { TreeItem } from '#ui/jsx';

import { sanitize } from '../../../shared/csf/csf';
import type { SidebarOptions } from './sidebarOptions';
import { isRoot, type RootRules, type TreeNode } from './sidebarTree';

export type SidebarEntry = TreeItem & {
  n: TreeNode;
  /** A top-level group shown as a section header. Its entries are not indented. */
  isRoot: boolean;
  depth: number;
  children?: SidebarEntry[];
};

type Matches = ReadonlySet<string> | null;

/** The entries that match, and those above them. */
export function sidebarItems(tree: TreeNode[], matches: Matches, rules: RootRules): SidebarEntry[] {
  const itemsOf = (nodes: TreeNode[], depth: number, isTop: boolean): SidebarEntry[] =>
    nodes.flatMap((n) => {
      const root = isTop && isRoot(n, rules);
      const children = itemsOf(n.children, root ? 0 : depth + 1, false);
      const isShown = matches === null || (n.id !== undefined && matches.has(n.id));
      if (!isShown && children.length === 0) return [];
      const own = { id: n.key, title: n.label, n, isRoot: root, depth };
      return [n.id !== undefined && children.length === 0 ? own : { ...own, children }];
    });
  return itemsOf(tree, 0, true);
}

type Opened = {
  expanded: ReadonlySet<string>;
  matches: Matches;
  selectedId: string | undefined;
  options?: SidebarOptions | undefined;
};

/**
 * The keys of the entries that are open: all while searching. A section is open unless it was closed
 * (or the other way round, with `collapsedRoots`), and a story while one of its tests is selected.
 */
export function openKeys(items: SidebarEntry[], p: Opened): string[] {
  const out: string[] = [];
  const isOpen = ({ n, isRoot: root }: SidebarEntry): boolean =>
    p.matches !== null ||
    (root
      ? (p.options?.collapsedRoots?.includes(sanitize(n.key)) === true) ===
        p.expanded.has(`root:${n.key}`)
      : p.expanded.has(n.key) ||
        (n.id !== undefined && n.children.some((c) => c.id === p.selectedId)));
  const walk = (list: SidebarEntry[]): void => {
    list.forEach((item) => {
      if (item.children === undefined || !isOpen(item)) return;
      out.push(item.id);
      walk(item.children);
    });
  };
  walk(items);
  return out;
}
