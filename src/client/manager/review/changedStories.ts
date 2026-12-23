/**
 * The stories that a branch changed, in a catalog built with `soroe build --review <ref>`: the list the
 * build wrote (src/review/changed.ts) as a review, and which of them this browser has opened.
 */
import { isRecord, stringArray, stringOr } from '../../../guards';
import { t } from '../../i18n';
import { store } from '../store';

const SEEN = 'reviewSeen';

export type ChangedStories = {
  since: string;
  head: string;
  new: string[];
  modified: string[];
  affected: string[];
  shared: string[];
  unreachable: string[];
};

type Review = {
  title: string;
  description: string;
  collections: { title: string; rationale: string; storyIds: string[] }[];
  changedFiles: string[];
};

const strings = (v: unknown): string[] => stringArray(v) ?? [];

/** What a point to compare with shows when the build wrote no list for it: nothing, not another point's changes. */
export const NO_LIST: ChangedStories = {
  since: '',
  head: '',
  new: [],
  modified: [],
  affected: [],
  shared: [],
  unreachable: [],
};

/** Nothing when the file is missing, for example because the host did not get it. */
export async function loadChangedStories(file: string): Promise<ChangedStories | undefined> {
  try {
    const res = await fetch(file);
    const v: unknown = await res.json();
    if (!res.ok || !isRecord(v)) return undefined;
    return {
      since: stringOr(v['since'], ''),
      head: stringOr(v['head'], ''),
      new: strings(v['new']),
      modified: strings(v['modified']),
      affected: strings(v['affected']),
      shared: strings(v['shared']),
      unreachable: strings(v['unreachable']),
    };
  } catch {
    return undefined;
  }
}

/** The list in the UI's language, with the stories that changed the most first. `point` is what the UI calls the catalog it compares with. */
export function reviewOf(list: ChangedStories, point: string): Review {
  const title = t('Changed stories');
  if (list === NO_LIST) {
    const description = t(
      'No list of changed stories was built for “{title}”. To get one, give the catalog the git ref it was built from: `ref` in `compare`, or one more `--review`.',
      { title: point },
    );
    return { title, description, collections: [], changedFiles: [] };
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
      title: t('Related stories'),
      rationale: t('They use something that changed.'),
      storyIds: list.affected,
    },
  ].filter((c) => c.storyIds.length > 0);
  const since = { ref: list.since };
  return {
    title,
    description:
      collections.length === 0
        ? t('No story changed since `{ref}`.', since)
        : t('What changed since `{ref}`.', since),
    collections,
    changedFiles: [],
  };
}

/** The list as the sidebar's change statuses (story id → value). */
export const changesOf = (list: ChangedStories): Record<string, string> =>
  Object.fromEntries(
    (['affected', 'modified', 'new'] as const).flatMap((status) =>
      list[status].map((id) => [id, `status-value:${status}`]),
    ),
  );

/**
 * The stories opened from the review. The next commit starts anew: they may have changed again. So
 * does another point to compare with: the same story was seen beside another version.
 */
export function seenStories({ head, since }: ChangedStories): ReadonlySet<string> {
  const saved = store.get(SEEN);
  // Marks from before there were several points name no point
  const same = isRecord(saved) && saved['head'] === head && (saved['since'] ?? since) === since;
  return new Set(same ? strings(saved['ids']) : []);
}

export function markSeen(list: ChangedStories, id: string): void {
  const ids = [...new Set([...seenStories(list), id])];
  store.set(SEEN, { head: list.head, since: list.since, ids });
}
