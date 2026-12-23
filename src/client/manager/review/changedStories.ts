/**
 * The stories that a branch changed, in a catalog built with `soroe build --review <ref>`: the list the
 * build wrote (src/review/changed.ts) as a review, and which of them this browser has opened.
 */
import { isRecord, stringArray, stringOr } from '../../../guards';
import { t } from '../../i18n';
import { store } from '../store';

const FILE = 'review.json';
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

/** Nothing when the file is missing, for example because the host did not get it. */
export async function loadChangedStories(): Promise<ChangedStories | undefined> {
  try {
    const res = await fetch(FILE);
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

/** The list in the UI's language, with the stories that changed the most first. */
export function reviewOf(list: ChangedStories): Review {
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
    title: t('Changed stories'),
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

/** The stories opened from the review. The next commit starts anew: they may have changed again. */
export function seenStories({ head }: ChangedStories): ReadonlySet<string> {
  const saved = store.get(SEEN);
  return new Set(isRecord(saved) && saved['head'] === head ? strings(saved['ids']) : []);
}

export function markSeen(list: ChangedStories, id: string): void {
  store.set(SEEN, { head: list.head, ids: [...new Set([...seenStories(list), id])] });
}
