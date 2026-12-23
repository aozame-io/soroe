/**
 * The catalogs this one is compared with (`compare` in the config), the one that is chosen, and what
 * is known about each.
 */
import { isRecord } from '../../../guards';
import { composeRefIndex, toCompareRefs, type Ref } from '../../../options/refs';
import { t } from '../../i18n';
import { fetchRefIndex, refEntryOf } from '../sidebar/refs';
import { type CompareView, state } from '../state';

function readSources(): Ref[] {
  try {
    const parsed: unknown = JSON.parse(document.querySelector('#soroe-config')?.textContent ?? '');
    return isRecord(parsed) ? toCompareRefs(parsed['compare']) : [];
  } catch {
    return [];
  }
}

/** In the order of the config: the first is the one a comparison opens with. */
export const sources = readSources();

/** The catalog the comparison shows: the one the address names (`compareWith=`), else the first. */
export const source = (): Ref | undefined =>
  sources.find((s) => s.id === state.compareWith) ?? sources[0];

/** Chooses the catalog to compare with, for the comparison and for the list of changed stories. The caller writes the address. */
export function chooseSource(id: string): void {
  state.compareWith = id === sources[0]?.id ? undefined : id;
}

/** What the UI calls a catalog. Without a title, one of several is known by its address. */
export function nameOf(one: Ref): string {
  if (one.title !== '') return one.title;
  return sources.length > 1 ? one.url : t('Before');
}

/** Whether this page may reach into the catalog's frame: to scroll it, and to tell it what to show. */
export const onThisOrigin = (ref: Ref): boolean =>
  new URL(ref.url, location.href).origin === location.origin;

/** The ids of each catalog's stories, once loaded. */
const stories = new Map<Ref, Set<string> | 'loading' | 'failed'>();

/** Loads the list of the chosen catalog's stories when first asked, and says whether it did: a catalog nobody compares is not loaded. */
export async function loadSource(): Promise<boolean> {
  const from = source();
  if (from === undefined || stories.has(from)) return false;
  stories.set(from, 'loading');
  const answer = await fetchRefIndex(from);
  stories.set(
    from,
    answer !== undefined && 'data' in answer
      ? new Set([...composeRefIndex(from, answer.data).refEntries.values()].map((e) => e.id))
      : 'failed',
  );
  return true;
}

/** Only stories of this catalog: composed ones have no earlier version there. */
export const canCompare = (): boolean =>
  sources.length > 0 &&
  state.viewMode === 'story' &&
  state.selectedId !== undefined &&
  refEntryOf(state.selectedId) === undefined;

export type SourceStatus = 'loading' | 'failed' | 'missing' | 'ready';

export function sourceStatus(): SourceStatus {
  const from = source();
  const known = from === undefined ? undefined : stories.get(from);
  if (known === undefined || known === 'loading') return 'loading';
  if (known === 'failed') return 'failed';
  return state.selectedId !== undefined && known.has(state.selectedId) ? 'ready' : 'missing';
}

/** The view on screen now: nothing while the other catalog has no such story. */
export const comparing = (): CompareView | undefined =>
  canCompare() && state.compare !== undefined && sourceStatus() === 'ready'
    ? state.compare
    : undefined;
