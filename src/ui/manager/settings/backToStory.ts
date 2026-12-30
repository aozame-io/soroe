import type { App } from '../app';
import { state } from '../state';
import { syncUrl } from '../url';
import { renderPage } from './pages';

/** Leaves the page that is shown, for the story that was shown before. */
export function backToStory(app: App): void {
  if (state.selectedId === undefined) {
    state.page = undefined;
    renderPage();
    syncUrl(false);
  } else app.select(state.selectedId);
}
