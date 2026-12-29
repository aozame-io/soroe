/**
 * The stories that a branch changed, in a catalog built with `soroe build --review <ref>`: the list the
 * build wrote (src/review/changed.ts) as a review.
 */
import { readBody } from '../../../model/read';
import { ChangedStories, type ChangedDoc } from '../../../options/reviews';
import { t } from '../../i18n';
import { config } from '../state';
import type { ChangeValues } from './changes';
import { source, sources } from './compareSource';

/** A review as the page shows it. */
export type Review = {
  title: string;
  description: string;
  collections: {
    title: string;
    rationale: string;
    /** The pages of the catalog in it: stories, or docs pages when it has `docs`. */
    storyIds: string[];
    /** The group is of docs pages, also of deleted ones, which have no page to open. */
    docs?: ChangedDoc[];
  }[];
  createdAt?: number | undefined;
  stale?: boolean | undefined;
};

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

/** The lists of a catalog built with `--review`, by their file. `null`: on its way, or missing. */
const lists = new Map<string, ChangedStories | null>();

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
  return file === undefined ? undefined : (lists.get(file) ?? undefined);
}

/** Loads a list when it is first asked for. */
export async function loadList(file: string | null): Promise<void> {
  if (file === null || lists.has(file)) return;
  lists.set(file, null);
  lists.set(file, (await loadChangedStories(file)) ?? null);
}

/** The list in the UI's language, with the stories that changed the most first. `point` is what the UI calls the catalog it compares with. */
export function reviewOf(list: ChosenList, point: string): Review {
  const title = t('Changed stories');
  if (list === NO_LIST) {
    const description = t(
      'No list of changed stories was built for “{title}”. To get one, give the catalog the git ref it was built from: `ref` in `compare`, or one more `--review`.',
      { title: point },
    );
    return { title, description, collections: [] };
  }
  const collections = [
    {
      title: t('New stories'),
      rationale: t('Their story files were added.'),
      storyIds: list.new,
    },
    {
      title: t('Modified stories'),
      rationale: t('Their component, its styles or the story file changed.'),
      storyIds: list.modified,
    },
    {
      title: t('Docs pages'),
      rationale: t('Their text changed. Open one to see the lines that were added and removed.'),
      storyIds: list.docs.flatMap((d) => (d.status === 'deleted' ? [] : [d.id])),
      docs: list.docs,
    },
    {
      title: t('Related stories'),
      rationale: t('They use something that changed.'),
      storyIds: list.affected,
    },
  ].filter((c) => (c.docs ?? c.storyIds).length > 0);
  const since = { ref: list.since };
  return {
    title,
    description:
      collections.length === 0
        ? t('No story changed since `{ref}`.', since)
        : t('What changed since `{ref}`.', since),
    collections,
  };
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
