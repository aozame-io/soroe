/**
 * Puts the sidebar tree on the page. While it shows the same data, its rows stay and only take over
 * what the reader changed (open branches, the selection). Otherwise it is drawn anew. Either way
 * the keyboard focus stays on its row.
 */
import { treeView, type SidebarProps, type TreeView } from './sidebar';

let last: { p: SidebarProps; view: TreeView } | undefined;

/** Everything a row shows apart from `selectedId` and `expanded`. */
const sameRows = (a: SidebarProps, b: SidebarProps): boolean =>
  a.tree === b.tree &&
  a.statuses === b.statuses &&
  a.matches === b.matches &&
  a.options === b.options &&
  a.modifiedFilter === b.modifiedFilter;

/** Draws the tree in `body`, with `after` below it. */
export function drawSidebar(body: HTMLElement, p: SidebarProps, after: Node[]): void {
  if (last?.view.el.parentNode === body && sameRows(last.p, p)) {
    last.view.sync(p);
    while (last.view.el.nextSibling !== null) last.view.el.nextSibling.remove();
    body.append(...after);
    return;
  }
  const focused = last?.view.focused();
  const view = treeView(p);
  body.replaceChildren(view.el, ...after);
  if (focused !== undefined) view.focus(focused);
  last = { p, view };
}
