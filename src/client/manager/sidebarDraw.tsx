/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** Puts the sidebar tree on the page. */
import { render } from '#preact';

import { Sidebar, type SidebarProps } from './sidebar';
import type { SidebarRows } from './sidebarRow';
import type { TreeNode } from './sidebarTree';
import { Dom } from './view';

export type { SidebarProps } from './sidebar';

/** Everything a row shows apart from `selectedId` and `expanded`. */
const sameRows = (a: SidebarRows, b: SidebarRows): boolean =>
  a.tree === b.tree &&
  a.statuses === b.statuses &&
  a.matches === b.matches &&
  a.options === b.options &&
  a.modifiedFilter === b.modifiedFilter;

type Drawn = {
  body: HTMLElement;
  rows: SidebarRows;
  selectedId: string | undefined;
  expanded: ReadonlySet<string>;
};
let last: Drawn | undefined;

/** The entries to look at again: those opened, closed, selected or left since, and all above them. */
function changedSince(before: Drawn, p: SidebarProps): Set<TreeNode> {
  const keys = new Set(
    // A section header is toggled with `root:<key>`
    [...before.expanded.symmetricDifference(p.expanded)].map((k) => k.replace(/^root:/u, '')),
  );
  const ids = before.selectedId === p.selectedId ? [] : [before.selectedId, p.selectedId];
  const changed = new Set<TreeNode>();
  const visit = (n: TreeNode, isTop = false): boolean => {
    let hit = keys.has(n.key) || (n.id !== undefined && ids.includes(n.id));
    // What is below a closed branch is not on the page
    if (isTop || n.id !== undefined || p.matches !== null || p.expanded.has(n.key))
      for (const c of n.children) hit = visit(c) || hit;
    if (hit) changed.add(n);
    return hit;
  };
  if (keys.size > 0 || ids.length > 0) for (const n of p.tree) visit(n, true);
  return changed;
}

/** Draws the tree in `body`, with `after` below it. Only the entries that changed are drawn again. */
export function drawSidebar(body: HTMLElement, p: SidebarProps, after: Node[] = []): void {
  const before = last?.body === body && sameRows(last.rows, p) ? last : undefined;
  const rows = before?.rows ?? p;
  const changed = before === undefined ? new Set<TreeNode>() : changedSince(before, p);
  last = { body, rows, selectedId: p.selectedId, expanded: new Set(p.expanded) };
  render(
    <>
      <Sidebar p={p} rows={rows} changed={changed} />
      {after.map((node, i) => (
        // oxlint-disable-next-line react/no-array-index-key -- 中身は毎回作り直した要素で、並びのほかに目印が無い
        <Dom key={i} node={node} />
      ))}
    </>,
    body,
  );
}

/** The tree as an element of its own. */
export function renderTree(p: SidebarProps): Element {
  const box = document.createElement('div');
  drawSidebar(box, p);
  const [tree] = box.children;
  if (tree === undefined) throw new Error('the sidebar drew nothing');
  return tree;
}
