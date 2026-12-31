/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
import { Dom } from '../canvas/view';
import type { SidebarItem, SidebarOptions } from './sidebarOptions';

export type RowLabelProps = { item: SidebarItem; options: SidebarOptions | undefined };

/** The project's own label. A component, so that only the rows on the page ask for theirs. */
export function RowLabel({ item, options }: RowLabelProps) {
  const own = options?.renderLabel?.(item) ?? item.name;
  return own instanceof Node ? <Dom node={own} /> : <>{own}</>;
}
