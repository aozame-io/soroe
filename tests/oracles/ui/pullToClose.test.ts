/**
 * When letting go of a bottom sheet closes it (`Drawer side="bottom"`).
 *
 *   pulled up, or not at all            → stays, however fast
 *   pulled down past 3/10 of its height → closes, however slowly
 *   pulled down less and held still     → stays
 *
 * Between these, a flick decides; how fast a flick is belongs to the feel and is not promised.
 */
import { expect } from 'bun:test';

import { double, integer, record } from 'fast-check';

import { closesAt } from '../../../packages/ui/jsx/lib/sheet';
import { oracle } from '../oracle';

type Pull = { height: number; part: number; speed: number };

/** `part` is how far it was pulled, as a part of the sheet's height: negative is up. */
const pulls = record({
  height: integer({ min: 40, max: 2000 }),
  part: double({ min: -2, max: 2, noNaN: true }),
  speed: double({ min: -5, max: 5, noNaN: true }),
});

oracle<Pull>({
  law: 'for every pull of a bottom sheet: up never closes it, far down always does, a short one held still does not',
  authority: 'docs/ui/phones.md, "A sheet from the bottom"',
  inputs: pulls,
  edges: [
    { height: 200, part: 0, speed: 5 },
    { height: 200, part: -1, speed: 5 },
    { height: 200, part: 0.31, speed: -5 },
    { height: 200, part: 0.29, speed: 0 },
    { height: 40, part: 2, speed: 0 },
  ],
  check: async ({ height, part, speed }) => {
    const closes = closesAt(height * part, speed, height);
    if (part <= 0) expect(closes).toBe(false);
    else if (part > 0.3) expect(closes).toBe(true);
    else if (speed <= 0) expect(closes).toBe(false);
    await Promise.resolve();
  },
});
