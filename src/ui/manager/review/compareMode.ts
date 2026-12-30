/** Turning the comparison on and off: from the toolbar, the sidebar and the list of changes. */
import type { App } from '../app';
import { type CompareView, config, state, store } from '../state';
import { syncUrl } from '../url';
import { showOnlyChanged } from './changes';
import { sources } from './compareSource';

/** The view used last. */
export const lastView = (): CompareView => store.get('compareView') ?? 'slider';

/** Turns the comparison on, when there is a catalog to compare with. Whoever calls it draws the screen. */
export function startCompare(): void {
  if (sources.length > 0) state.compare ??= lastView();
}

/** Turns it off, and the sidebar lists every story again. Whoever calls it draws the screen. */
export function stopCompare(): void {
  state.compare = undefined;
  if (config.review) showOnlyChanged(false);
}

/** The address, the sidebar and the toolbar follow the comparison that was turned on or off. */
export function showCompare(app: App): void {
  syncUrl();
  app.renderSidebar();
  app.renderToolbar();
}

export function toggleCompare(app: App): void {
  if (state.compare === undefined) startCompare();
  else stopCompare();
  showCompare(app);
}
