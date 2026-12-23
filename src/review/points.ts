/**
 * Which lists of changed stories a build writes (`soroe build --review`): one for each catalog of
 * `compare` whose git ref is known. The manager shows the list of the catalog that is chosen.
 */
/** The list of the first catalog of `compare`, and of a build that compares with none. */
const REVIEW_FILE = 'review.json';

export type ReviewPoint = {
  /** The file the list is written to. */
  file: string;
  /** The catalog of `compare` it belongs to. Without one, it is the list every catalog shows. */
  id?: string;
  /** The git ref the stories are compared with. */
  since: string;
};

/**
 * `given` are the refs of `--review`, which go with the catalogs in their order. A catalog without
 * one uses the `ref` of its config, and gets no list of its own when it has none either. Nothing is
 * written unless `--review` was given: the lists need the git history, which not every build has.
 */
export function reviewPoints(
  compare: readonly { id: string; ref?: string }[],
  given: readonly string[],
): ReviewPoint[] {
  const [first, ...more] = given;
  if (first === undefined) return [];
  if (given.length > Math.max(compare.length, 1))
    throw new Error(
      `--review: ${String(given.length)} refs, but ${String(compare.length)} catalogs to compare with (\`compare\` or --compare). Each ref goes with one catalog, in their order.`,
    );
  const others = compare.slice(1).flatMap(({ id, ref }, i): ReviewPoint[] => {
    const since = more[i] ?? ref;
    return since === undefined ? [] : [{ file: `review-${id}.json`, id, since }];
  });
  return [{ file: REVIEW_FILE, since: first }, ...others];
}
