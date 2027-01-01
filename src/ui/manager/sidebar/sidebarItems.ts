/** The sidebar's entries as the items of a `Tree`, and which of them are open. */
import type { ComponentChildren } from '#preact';
import type { TreeItem } from '#ui/jsx';

import { sanitize } from '../../../shared/csf/csf';
import type { SidebarOptions } from './sidebarOptions';
import { iconOf, itemOf, labelOf, markOf, nameOf } from './sidebarRow';
import type { RowStatus } from './sidebarStatus';
import { isRoot, type RootRules, type TreeNode } from './sidebarTree';

/** A top-level group shown as a section header is a `section`. Its entries are not indented. */
export type SidebarEntry = TreeItem & { n: TreeNode; children?: SidebarEntry[] };

type Matches = ReadonlySet<string> | null;

/** What the rows show, apart from the selection and the open branches. The same object means the same rows. */
export type SidebarRows = {
  options?: SidebarOptions | undefined;
  tree: TreeNode[];
  matches: Matches;
  /** Another object when `options.renderLabel` may give other labels. */
  labelGlobals?: object | undefined;
  /** Status of each row that has one, by node key (`treeStatuses`). */
  statuses?: Map<string, RowStatus> | undefined;
  /** The modified filter is on: modified rows show their change icon. */
  modifiedFilter?: boolean | undefined;
  /** The ⋯ button of a row (dev server only). */
  rowMenu?: ((n: TreeNode, isRoot: boolean) => ComponentChildren) | undefined;
};

const storyHref = (n: TreeNode): string | undefined =>
  n.id === undefined ? undefined : `?path=/${n.kind === 'docs' ? 'docs' : 'story'}/${n.id}`;

function entryOf(n: TreeNode, root: boolean, rows: SidebarRows): SidebarEntry {
  const row = { item: itemOf(n, root ? 'root' : n.kind), options: rows.options };
  const status = rows.statuses?.get(n.key);
  return {
    id: n.key,
    title: n.label,
    n,
    label: labelOf(row, status),
    name: nameOf(row),
    ...(root ? {} : { icon: iconOf(n.kind) }),
    href: storyHref(n),
    mark: markOf(status, rows.modifiedFilter),
    actions: rows.rowMenu?.(n, root),
    section: root,
    collapsible: root,
  };
}

/**
 * The entries that match, and those above them. `made` keeps what was made for each node while only the
 * filter changes: typing in it makes nothing again, and `Tree` leaves the rows that stay alone.
 */
export function sidebarItems(
  rows: SidebarRows,
  rules: RootRules,
  made = new Map<TreeNode, SidebarEntry>(),
): SidebarEntry[] {
  const { matches } = rows;
  const entryFor = (n: TreeNode, isTop: boolean): SidebarEntry => {
    const entry = made.get(n) ?? entryOf(n, isTop && isRoot(n, rules), rows);
    made.set(n, entry);
    return entry;
  };
  const itemsOf = (nodes: TreeNode[], isTop: boolean): SidebarEntry[] =>
    nodes.flatMap((n) => {
      const children = itemsOf(n.children, false);
      const isShown = matches === null || (n.id !== undefined && matches.has(n.id));
      if (!isShown && children.length === 0) return [];
      const item = entryFor(n, isTop);
      return [n.id !== undefined && children.length === 0 ? item : { ...item, children }];
    });
  return itemsOf(rows.tree, true);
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
  const isOpen = ({ n, section }: SidebarEntry): boolean =>
    p.matches !== null ||
    (section === true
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
