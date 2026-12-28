/**
 * The models of the two reviews. The curated one goes from an agent (`soroe tools review create`) to the dev
 * server, and from there to the manager. The list of changed stories is a file that
 * `soroe build --review` writes into the catalog (src/review/changed.ts), and the manager reads.
 */
import {
  array,
  boolean,
  nullable,
  object,
  optional,
  safeParse,
  type InferOutput,
} from '#vendor/valibot.js';

import { listOf } from '../model/lists';
import { FilePath, StoryId } from '../model/names';
import { amount, shownText, text } from '../model/text';

const LIMITS = { title: 500, description: 20_000, rationale: 5000, path: 4096 };
const ReviewTitle = text('ReviewTitle', { min: 1, max: LIMITS.title });

const Collection = object({
  title: ReviewTitle,
  rationale: text('ReviewRationale', { min: 0, max: LIMITS.rationale }),
  storyIds: array(StoryId),
});

const NewReview = object({
  title: ReviewTitle,
  description: text('ReviewDescription', { min: 0, max: LIMITS.description }),
  collections: array(Collection),
  changedFiles: array(FilePath),
});
/** A review as an agent wrote it. */
export type NewReview = InferOutput<typeof NewReview>;

/** When the server took a review (unix ms). */
export const UnixTime = amount('UnixTime', { min: 0, max: 8.64e15, whole: false });

const Review = object({
  ...NewReview.entries,
  createdAt: optional(UnixTime),
  /** Files changed after it was made: it may not show the stories as they are now. */
  stale: optional(boolean()),
});

export const ReviewState = object({ current: nullable(Review), pending: nullable(Review) });
export type ReviewState = InferOutput<typeof ReviewState>;

const upTo = (max: number): string => `up to ${String(max)} characters`;
/** What each field must be, for the agent that has to correct it. */
const EXPECTED = {
  title: `expected string of 1 to ${String(LIMITS.title)} characters`,
  description: `expected string of ${upTo(LIMITS.description)}`,
  collections: `expected an array of \`{ title, rationale, storyIds }\` (title: 1 to ${String(LIMITS.title)} characters, rationale: ${upTo(LIMITS.rationale)})`,
  changedFiles: `expected an array of strings of 1 to ${String(LIMITS.path)} characters`,
} satisfies Record<keyof NewReview, string>;

/** The review, or what is wrong with it, one line for each field. */
export function readReview(
  value: unknown,
): { kind: 'review'; review: NewReview } | { kind: 'problems'; problems: string[] } {
  const result = safeParse(NewReview, value);
  if (result.success) return { kind: 'review', review: result.output };
  const wrong = new Set(result.issues.map(({ path }) => path?.[0].key));
  const problems = Object.entries(EXPECTED).flatMap(([key, expected]) =>
    wrong.has(key) ? [`- \`${key}\`: ${expected}`] : [],
  );
  return {
    kind: 'problems',
    problems: problems.length === 0 ? ['- the review must be an object'] : problems,
  };
}

const StoryIds = listOf(StoryId);
const Files = listOf(FilePath);

/** The list of the stories that a branch changed. What is missing from the file is empty. */
export const ChangedStories = object({
  since: shownText('GitRef', { max: 500 }),
  head: shownText('Commit', { max: 100 }),
  new: StoryIds,
  modified: StoryIds,
  affected: StoryIds,
  shared: Files,
  unreachable: Files,
});
export type ChangedStories = InferOutput<typeof ChangedStories>;

/** Which stories of a list this browser has opened. Marks from before there were several points name no point. */
export const SeenStories = object({
  head: shownText('Commit', { max: 100 }),
  since: optional(shownText('GitRef', { max: 500 })),
  ids: StoryIds,
});
