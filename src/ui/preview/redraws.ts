/**
 * Drawing a story again while its first render, with the play function, still runs: a decorator set
 * its state, or `play` clicked something that updates the args. As in Storybook, `play` goes on, on
 * the story as it is now. Starting over would drop the rest of `play`, and the test would pass
 * without it.
 */
export type Redraws = {
  /** Draws the story again once it is on screen. Asked twice before that happened, it draws once. */
  ask: () => Promise<void>;
  /** The story is on screen (or never will be): it can be drawn again from now on. */
  ready: () => void;
  /** Waits for what was asked so far. */
  settled: () => Promise<unknown>;
};

export function createRedraws(draw: () => Promise<void>): Redraws {
  const shown = Promise.withResolvers<undefined>();
  let last: Promise<unknown> = shown.promise;
  let next: Promise<void> | undefined;
  const after = async (before: Promise<unknown>): Promise<void> => {
    await before;
    next = undefined;
    await draw();
  };
  return {
    ask: () => {
      next ??= after(last);
      last = next;
      return next;
    },
    ready: () => {
      shown.resolve(undefined);
    },
    settled: () => last,
  };
}
