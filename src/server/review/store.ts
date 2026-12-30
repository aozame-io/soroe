/**
 * The dev server's curated review (Storybook 11's `core/review` service): the review an agent
 * published, a newer one waiting until the person takes it, and whether files changed since.
 */
import { read } from '../../shared/model/read';
import { UnixTime, type NewReview, type ReviewState } from '../../shared/options/reviews';
import type { StoryIndex } from '../../shared/types';

type Review = NonNullable<ReviewState['current']>;

/** Story ids of a review that are not stories of the index (docs pages cannot be shown). */
export function unknownStoryIds(review: NewReview, index: StoryIndex): string[] {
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
    publish(review: NewReview): void {
      const next = { ...copy(review), createdAt: read(UnixTime, now()) };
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
      (['current', 'pending'] as const).forEach((key) => {
        const r = state[key];
        if (r?.createdAt !== undefined && r.stale !== true && changedAt > r.createdAt) {
          state[key] = { ...r, stale: true };
          marked = true;
        }
      });
      return marked;
    },
  };
}
