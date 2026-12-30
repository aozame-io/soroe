/**
 * The stories that a branch changed, in a catalog built with `soroe build --review <ref>`: the list the
 * build wrote (src/server/review/changed.ts).
 */
import { readBody } from '../../../shared/model/read';
import { ChangedStories } from '../../../shared/options/reviews';
import { t } from '../../common/i18n';
import { config } from '../state';
import type { ChangeValues } from './changes';
import { source, sources } from './compareSource';

/** What a point to compare with shows when the build wrote no list for it: nothing, not another point's changes. */
export const NO_LIST = {
  since: '',
  new: [],
  modified: [],
  affected: [],
  shared: [],
  unreachable: [],
  docs: [],
} satisfies Record<keyof ChangedStories, string | never[]>;
/** The list of the chosen point. */
export type ChosenList = ChangedStories | typeof NO_LIST;

/** Nothing when the file is missing, for example because the host did not get it. */
async function loadChangedStories(file: string): Promise<ChangedStories | undefined> {
  try {
    const res = await fetch(file);
    return res.ok ? await readBody(ChangedStories, res) : undefined;
  } catch {
    return undefined;
  }
}

/** The lists of a catalog built with `--review`, by their file. */
const lists = new Map<string, ChangedStories | 'loading' | 'missing'>();

/**
 * The list of the catalog that is chosen to compare with: `review.json` for the first one, and `null`
 * for another one that the build wrote no list for. The first one's would show the wrong changes.
 */
export function listFile(): string | null | undefined {
  if (!config.review) return undefined;
  const chosen = source();
  if (chosen === undefined || chosen === sources[0]) return 'review.json';
  return config.reviews[chosen.id] ?? null;
}

export function changedNow(): ChosenList | undefined {
  const file = listFile();
  if (file === null) return NO_LIST;
  const found = file === undefined ? undefined : lists.get(file);
  return typeof found === 'object' ? found : undefined;
}

/** The chosen point has a list that is not here yet. */
export function isListLoading(): boolean {
  const file = listFile();
  return typeof file === 'string' && (lists.get(file) ?? 'loading') === 'loading';
}

/** Loads a list when it is first asked for. */
export async function loadList(file: string | null): Promise<void> {
  if (file === null || lists.has(file)) return;
  lists.set(file, 'loading');
  lists.set(file, (await loadChangedStories(file)) ?? 'missing');
}

/** What the list is of, or why there is none, in the UI's language. `point` is what the UI calls the catalog it compares with. */
export function sinceWhen(list: ChosenList, point: string): string {
  if (list === NO_LIST)
    return t(
      'No list of changed stories was built for “{title}”. To get one, give the catalog the git ref it was built from: `ref` in `compare`, or one more `--review`.',
      { title: point },
    );
  const count = list.new.length + list.modified.length + list.affected.length + list.docs.length;
  const since = { ref: list.since };
  return count === 0
    ? t('No story changed since `{ref}`.', since)
    : t('What changed since `{ref}`.', since);
}

const pagesOf = (list: ChosenList, status: 'modified' | 'new'): string[] =>
  list.docs.flatMap((d) => (d.status === status ? [d.id] : []));

const values = (status: 'affected' | 'modified' | 'new', ids: string[]): ChangeValues =>
  Object.fromEntries(ids.map((id) => [id, `status-value:${status}` as const]));

/** The list as the sidebar's change statuses (id of a story or docs page → value). */
export function changesOf(list: ChosenList): ChangeValues {
  return {
    ...values('affected', list.affected),
    ...values('modified', [...list.modified, ...pagesOf(list, 'modified')]),
    ...values('new', [...list.new, ...pagesOf(list, 'new')]),
  };
}

/** `ids`, the order of the sidebar, without what did not change, and with what changed the most first. */
export function inOrder(list: ChosenList, ids: readonly string[]): string[] {
  const groups = [
    [...list.modified, ...pagesOf(list, 'modified')],
    [...list.new, ...pagesOf(list, 'new')],
    list.affected,
  ].map((group) => new Set<string>(group));
  return groups.flatMap((group) => ids.filter((id) => group.has(id)));
}
