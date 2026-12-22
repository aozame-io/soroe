/** Passes the results of a run on in batches, so that a fast run does not flood the pages. */
import type { StoryResult } from '../client/preview/recorder';

/** Storybook's value. */
const FLUSH_MS = 500;

export function resultBatch(deliver: (results: StoryResult[]) => void): {
  add: (result: StoryResult) => void;
  flush: () => void;
} {
  let waiting: StoryResult[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  const flush = (): void => {
    clearTimeout(timer);
    timer = undefined;
    const results = waiting;
    waiting = [];
    if (results.length > 0) deliver(results);
  };
  return {
    add: (result) => {
      waiting.push(result);
      timer ??= setTimeout(flush, FLUSH_MS);
    },
    flush,
  };
}
