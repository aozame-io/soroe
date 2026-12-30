/** The list of stories: the catalog's own, with those of the composed catalogs. */
import { mergeIndexes } from '../../../shared/options/refs';
import type { StoryIndex } from '../../../shared/types';
import type { App } from '../app';
import { indexFailed } from '../canvas/canvasLoading';
import { QUIET_MS } from '../canvas/canvasWait';
import { state } from '../state';
import { loadRefs, refIndexEntries } from './refs';

export async function loadIndex(own: Promise<StoryIndex>): Promise<void> {
  state.index = mergeIndexes(await own, refIndexEntries());
  state.indexLoaded = true;
}

/**
 * The list the page starts with. The sidebar shows its shape once it takes a while. `false`: it did
 * not come, which is said over the canvas.
 */
export async function loadFirstIndex(
  app: Pick<App, 'renderSidebar'>,
  own: Promise<StoryIndex>,
  onRefsJoined: () => void,
): Promise<boolean> {
  const slow = setTimeout(app.renderSidebar, QUIET_MS);
  try {
    await loadRefs(onRefsJoined);
    await loadIndex(own);
    return true;
  } catch (error) {
    console.error('[soroe] could not load the list of stories', error);
    indexFailed(error);
    return false;
  } finally {
    clearTimeout(slow);
  }
}
