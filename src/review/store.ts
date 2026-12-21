/**
 * The dev server's curated review (Storybook 11's `core/review` service): the review an agent
 * published, a newer one waiting until the person takes it, and whether files changed since.
 */
import { isRecord } from '../guards';
import type { StoryIndex } from '../types';

type ReviewCollection = { title: string; rationale: string; storyIds: string[] };

export type Review = {
  title: string;
  description: string;
  collections: ReviewCollection[];
  changedFiles: string[];
  /** When the server took it (unix ms). */
  createdAt?: number | undefined;
  /** Files changed after it was made: it may not show the stories as they are now. */
  stale?: boolean | undefined;
};

export type ReviewState = { current: Review | null; pending: Review | null };

const strings = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((s) => typeof s === 'string');

function isCollection(v: unknown): v is ReviewCollection {
  return (
    isRecord(v) &&
    typeof v['title'] === 'string' &&
    typeof v['rationale'] === 'string' &&
    strings(v['storyIds'])
  );
}

/** Problems with a review's shape, one line each; empty when it is fine. */
export function reviewProblems(v: unknown): string[] {
  if (!isRecord(v)) return ['- the review must be an object'];
  const problems: string[] = [];
  for (const key of ['title', 'description'])
    if (typeof v[key] !== 'string') problems.push(`- \`${key}\`: expected string`);
  const { collections } = v;
  if (!Array.isArray(collections) || !collections.every((c) => isCollection(c)))
    problems.push('- `collections`: expected an array of `{ title, rationale, storyIds }`');
  if (!strings(v['changedFiles'])) problems.push('- `changedFiles`: expected an array of strings');
  return problems;
}

export function isReview(v: unknown): v is Review {
  return reviewProblems(v).length === 0;
}

/** Story ids of a review that are not stories of the index (docs pages cannot be shown). */
export function unknownStoryIds(review: Review, index: StoryIndex): string[] {
  const ids = [...new Set(review.collections.flatMap((c) => c.storyIds))];
  return ids.filter((id) => index.entries[id]?.type !== 'story');
}

const copy = (r: Review): Review => ({
  title: r.title,
  description: r.description,
  collections: r.collections.map((c) => ({
    title: c.title,
    rationale: c.rationale,
    storyIds: [...c.storyIds],
  })),
  changedFiles: [...r.changedFiles],
  createdAt: r.createdAt,
  stale: r.stale,
});

export function createReviewStore(now: () => number = Date.now) {
  const state: ReviewState = { current: null, pending: null };
  return {
    state: (): ReviewState => ({
      current: state.current && copy(state.current),
      pending: state.pending && copy(state.pending),
    }),
    /** A new review: shown at once when none is, else held until the person takes it. */
    publish(review: Review): void {
      const next = { ...copy(review), createdAt: now(), stale: undefined };
      if (state.current === null) state.current = next;
      else state.pending = next;
    },
    accept(): void {
      if (state.pending === null) return;
      state.current = state.pending;
      state.pending = null;
    },
    dismiss(): void {
      state.current = null;
      state.pending = null;
    },
    /** Files changed at `changedAt`: reviews made before then may be out of date. Whether any was. */
    markStale(changedAt: number): boolean {
      let marked = false;
      for (const key of ['current', 'pending'] as const) {
        const r = state[key];
        if (r?.createdAt !== undefined && r.stale !== true && changedAt > r.createdAt) {
          state[key] = { ...r, stale: true };
          marked = true;
        }
      }
      return marked;
    },
  };
}
