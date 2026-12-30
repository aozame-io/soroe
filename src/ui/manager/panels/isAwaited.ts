/** What a panel may not say yet of the story that was just chosen. */
import { state } from '../state';

/** The story has not come: whether it has args or code is not known. A docs page never says. */
export const isAwaited = (): boolean =>
  state.awaited && state.error === undefined && state.viewMode === 'story';

/** Its play function is announced by the index, and has not started. */
export function isPlayAwaited(): boolean {
  if (state.error !== undefined || state.viewMode !== 'story') return false;
  const entry = state.selectedId === undefined ? undefined : state.index.entries[state.selectedId];
  return state.awaited || entry?.tags.includes('play-fn') === true;
}
