/**
 * The sidebar in a narrow window lies over the canvas and over its own toolbar button, so, as in
 * Storybook, it starts closed, and picking a story or a tap beside it closes it.
 */
import type { App } from './app';
import { applyLayout } from './layout';
import { isNarrow, NARROW } from './narrow';
import { getConfig } from './registry';
import { state, store } from './state';
import { app as root, main as mainEl } from './ui';

export function closeNarrowSidebar(app: App): void {
  if (!isNarrow() || !state.sidebarOpen) return;
  state.sidebarOpen = false;
  applyLayout(app);
}

export function listenToNarrow(app: App): void {
  // The backdrop is on <main>, which is inert below it: the tap reaches what holds <main>
  root.addEventListener('click', (e) => {
    if (e.target === mainEl || e.target === root) closeNarrowSidebar(app);
  });
  matchMedia(NARROW).addEventListener('change', () => {
    const stored = store.get('sidebarOpen');
    const wide = typeof stored === 'boolean' ? stored : (getConfig().showNav ?? true);
    state.sidebarOpen = !isNarrow() && wide;
    applyLayout(app);
  });
}
