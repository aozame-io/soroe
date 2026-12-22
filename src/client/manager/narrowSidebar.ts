/**
 * The sidebar in a narrow window lies over the canvas and over its own toolbar button, so, as in
 * Storybook, it starts closed, and picking a story or a tap beside it closes it.
 */
import type { App } from './app';
import { applyLayout } from './layout';
import { isNarrow, NARROW } from './narrow';
import { getConfig } from './registry';
import { state, store } from './state';
import { main as mainEl } from './ui';

export function closeNarrowSidebar(app: App): void {
  if (!isNarrow() || !state.sidebarOpen) return;
  state.sidebarOpen = false;
  applyLayout(app);
}

export function listenToNarrow(app: App): void {
  // The backdrop is a pseudo-element of <main>, so only a tap on it has <main> itself as target
  mainEl.addEventListener('click', (e) => {
    if (e.target === mainEl) closeNarrowSidebar(app);
  });
  matchMedia(NARROW).addEventListener('change', () => {
    const stored = store.get('sidebarOpen');
    const wide = typeof stored === 'boolean' ? stored : (getConfig().showNav ?? true);
    state.sidebarOpen = !isNarrow() && wide;
    applyLayout(app);
  });
}
