/**
 * Walking a deck whose slides have steps (parts that come one by one).
 *
 *   steps [2, 0, 1]: Next, Next, Next, Next, Next → 5 presses from the title to the end, never more
 *   Next then Previous                            → where you were
 *
 * The expected answers come from counting, not from the walk: a deck with `n` slides and `s` steps in
 * all needs `n - 1 + s` presses of Next from its start (nothing shown on the first slide) to its end.
 */
import { expect } from 'bun:test';

import { array, integer, record } from 'fast-check';

import { afterStep, type Place } from '../../../packages/addon-slides/src/slides';
import { range } from '../../support/range';
import { oracle } from '../oracle';

const decks = array(integer({ min: 0, max: 4 }), { minLength: 1, maxLength: 8 });

oracle({
  law: 'For every deck, Next shows each step of each slide once, in order, and then stops at the end',
  authority: 'docs/writing-docs/slides.md at 8c2b5452, "Show a list one item at a time"',
  inputs: decks,
  edges: [[0], [3], [0, 0], [2, 0, 1], [0, 4]],
  check: async (steps) => {
    const total = steps.reduce((sum, n) => sum + n, 0);
    const presses = steps.length - 1 + total;
    let at: Place = { slide: 0, step: 0 };
    const seen = [at];
    range(0, presses + 2).forEach(() => {
      at = afterStep('next', at, steps);
      seen.push(at);
    });
    // Every press before the end leads somewhere new: one slide or one step further, never both
    range(1, presses + 1).forEach((i) => {
      const [before, after] = [seen[i - 1], seen[i]];
      if (before === undefined || after === undefined) throw new Error('unreachable');
      const moved = after.slide - before.slide;
      expect([0, 1]).toContain(moved);
      expect(after.step).toBe(moved === 0 ? before.step + 1 : 0);
      expect(after.step).toBeLessThanOrEqual(steps[after.slide] ?? 0);
    });
    const end = { slide: steps.length - 1, step: steps.at(-1) ?? 0 };
    expect(seen[presses]).toEqual(end);
    expect(seen.at(-1)).toEqual(end);
    await Promise.resolve();
  },
});

/** A place of a deck: a slide, and no more steps than it has. */
const places = record({
  steps: decks,
  slide: integer({ min: 0, max: 7 }),
  step: integer({ min: 0, max: 4 }),
}).map(({ steps, slide, step }) => {
  const s = slide % steps.length;
  return { steps, at: { slide: s, step: Math.min(step, steps[s] ?? 0) } };
});

oracle({
  law: 'For every place but the end of a deck, Previous after Next leads back to it',
  authority: 'docs/writing-docs/slides.md at 8c2b5452, "Show a list one item at a time"',
  inputs: places,
  edges: [
    { steps: [2, 0], at: { slide: 0, step: 2 } },
    { steps: [0, 3], at: { slide: 0, step: 0 } },
    { steps: [1], at: { slide: 0, step: 0 } },
  ],
  check: async ({ steps, at }) => {
    const atEnd = at.slide === steps.length - 1 && at.step === (steps[at.slide] ?? 0);
    const back = afterStep('previous', afterStep('next', at, steps), steps);
    if (!atEnd) expect(back).toEqual(at);
    await Promise.resolve();
  },
});
