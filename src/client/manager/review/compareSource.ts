/**
 * The catalogs this one is compared with (`compare` in the config), the one that is chosen, and what
 * is known about each.
 */
import { argsLostInUrl } from '../../../csf/urlArgs';
import type { Maker } from '../../../options/catalogIndex';
import { toCompareRefs, type Ref } from '../../../options/refs';
import { t } from '../../i18n';
import { pageConfig } from '../pageConfig';
import { fetchRefIndex, refEntryOf } from '../sidebar/refs';
import { config, type CompareView, diffArgs, state } from '../state';

/** In the order of the config: the first is the one a comparison opens with. */
export const sources: readonly Ref[] = toCompareRefs(pageConfig.compare);

/** The catalog the comparison shows: the one the address names (`compareWith=`), else the first. */
export const source = (): Ref | undefined =>
  sources.find((s) => s.id === state.compareWith) ?? sources[0];

/** Chooses the catalog to compare with, for the comparison and for the list of changed stories. The caller writes the address. */
export function chooseSource(id: string): void {
  state.compareWith = id === sources[0]?.id ? undefined : id;
}

/** The build listed what changed, and there is a catalog to compare with: the list belongs to the comparison. */
export const hasComparedList = (): boolean => config.review && sources.length > 0;

/** What the UI calls a catalog. Without a title, one of several is known by its address. */
export function nameOf(one: Ref): string {
  if (one.title !== '') return one.title;
  return sources.length > 1 ? one.url : t('Before');
}

/** Whether this page may reach into the catalog's frame: to scroll it, and to tell it what to show. */
export const onThisOrigin = (ref: Ref): boolean =>
  new URL(ref.url, location.href).origin === location.origin;

/** What each catalog's index says, once loaded. */
type Known = { stories: ReadonlySet<string>; maker: Maker };
const catalogs = new Map<Ref, Known | 'loading' | 'failed'>();

function known(): Known | undefined {
  const from = source();
  const found = from === undefined ? undefined : catalogs.get(from);
  return typeof found === 'object' ? found : undefined;
}

/** The chosen catalog comes from a Soroe whose format this one does not know. */
export const isNewer = (): boolean => known()?.maker.kind === 'newer';

/**
 * Whether the chosen catalog's frame is sent messages. They only reach this origin, and one from a
 * newer format could take them for something else. The others get everything in their address.
 */
export function takesMessages(): boolean {
  const from = source();
  return from !== undefined && onThisOrigin(from) && !isNewer();
}

/** The changed args that the chosen catalog may not show, as its address does not carry them. */
export const lostArgs = (): string[] =>
  takesMessages() ? [] : argsLostInUrl(diffArgs(), known()?.maker.kind === 'unmarked');

/** Loads the list of the chosen catalog's stories when first asked, and says whether it did: a catalog nobody compares is not loaded. */
export async function loadSource(): Promise<boolean> {
  const from = source();
  if (from === undefined || catalogs.has(from)) return false;
  catalogs.set(from, 'loading');
  const answer = await fetchRefIndex(from);
  catalogs.set(
    from,
    answer?.kind === 'index'
      ? { stories: new Set(answer.entries.map((e) => e.id)), maker: answer.maker }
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

/** `unfit`: what is on screen has no other version to compare with, such as a docs page. */
export type SourceStatus = 'loading' | 'failed' | 'missing' | 'unfit' | 'ready';

export function sourceStatus(): SourceStatus {
  if (!canCompare()) return 'unfit';
  const from = source();
  const found = from === undefined ? undefined : catalogs.get(from);
  if (found === undefined || found === 'loading') return 'loading';
  if (found === 'failed') return 'failed';
  return state.selectedId !== undefined && found.stories.has(state.selectedId)
    ? 'ready'
    : 'missing';
}

/** The view on screen now: nothing while the other catalog has no such story. */
export const comparing = (): CompareView | undefined =>
  canCompare() && state.compare !== undefined && sourceStatus() === 'ready'
    ? state.compare
    : undefined;
