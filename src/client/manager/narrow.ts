/** Whether the window is narrow (a phone): styles.css lays the sidebar over the canvas there. */
import { state, store } from './state';

/** Same width as in styles.css. */
export const NARROW = '(max-width: 760px)';

export const isNarrow = (): boolean => matchMedia(NARROW).matches;

/** Remembers whether the sidebar is open. Not in a narrow window: a wide one keeps its own state. */
export function storeSidebarOpen(): void {
  if (!isNarrow()) store.set('sidebarOpen', state.sidebarOpen);
}
