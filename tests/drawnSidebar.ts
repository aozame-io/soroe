/** The sidebar tree drawn on a page of its own, for the tests of what its rows show. */
import type { SidebarProps } from '../src/client/manager/sidebar/sidebar';
import { drawSidebar } from '../src/client/manager/sidebar/sidebarDraw';

type Shown = Omit<SidebarProps, 'onSearch'> & Partial<SidebarProps>;

export function drawnSidebar(props: Shown): Element {
  const box = document.createElement('div');
  drawSidebar(box, { onSearch: () => undefined, ...props });
  const [tree] = box.children;
  if (tree === undefined) throw new Error('the sidebar drew nothing');
  return tree;
}
