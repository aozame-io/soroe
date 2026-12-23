/** The catalog this one is compared with (`compare` in the config), and what is known about it. */
import { isRecord } from '../../../guards';
import { composeRefIndex, toCompareRef, type Ref } from '../../../options/refs';
import { fetchRefIndex, refEntryOf } from '../sidebar/refs';
import { type CompareView, state } from '../state';

function readSource(): Ref | undefined {
  try {
    const parsed: unknown = JSON.parse(document.querySelector('#soroe-config')?.textContent ?? '');
    return isRecord(parsed) ? toCompareRef(parsed['compare']) : undefined;
  } catch {
    return undefined;
  }
}

export const source = readSource();

/** The ids of its stories, once loaded. */
let stories: Set<string> | 'loading' | 'failed' | undefined;

/** Loads the list of its stories when first asked, and says whether it did: a catalog nobody compares is not loaded. */
export async function loadSource(): Promise<boolean> {
  if (source === undefined || stories !== undefined) return false;
  stories = 'loading';
  const answer = await fetchRefIndex(source);
  stories =
    answer !== undefined && 'data' in answer
      ? new Set([...composeRefIndex(source, answer.data).refEntries.values()].map((e) => e.id))
      : 'failed';
  return true;
}

/** Only stories of this catalog: composed ones have no earlier version there. */
export const canCompare = (): boolean =>
  source !== undefined &&
  state.viewMode === 'story' &&
  state.selectedId !== undefined &&
  refEntryOf(state.selectedId) === undefined;

export type SourceStatus = 'loading' | 'failed' | 'missing' | 'ready';

export function sourceStatus(): SourceStatus {
  if (stories === undefined || stories === 'loading') return 'loading';
  if (stories === 'failed') return 'failed';
  return state.selectedId !== undefined && stories.has(state.selectedId) ? 'ready' : 'missing';
}

/** The view on screen now: nothing while the other catalog has no such story. */
export const comparing = (): CompareView | undefined =>
  canCompare() && state.compare !== undefined && sourceStatus() === 'ready'
    ? state.compare
    : undefined;
