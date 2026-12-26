/** The focus in the sidebar tree. Its keys are those of the `Tree` of packages/ui. */
import { sidebarBody } from '../ui';

/** Moves the focus to the row with the tab stop. False when there is no row. */
export function focusTree(): boolean {
  const row = sidebarBody.querySelector<HTMLElement>('[role="treeitem"][tabindex="0"]');
  row?.focus();
  return row !== null;
}

/** The row the focus is in. */
export const focusedRow = (): HTMLElement | null => {
  const row = document.activeElement?.closest<HTMLElement>('[role="treeitem"]') ?? null;
  return row !== null && sidebarBody.contains(row) ? row : null;
};
