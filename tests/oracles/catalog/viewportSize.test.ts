/**
 * A viewport sized by hand is what the user asked for.
 *
 *   drag or type 500 × 300        → the global says `500-300`, and the preview is 500 × 300
 *   the same while it is rotated  → the preview is still 500 × 300
 *   with 16:9 kept, any drag      → the preview stays 16:9, to the pixel
 *
 * The expected size is the one asked for, moved into the limits; the ratio is checked on the result.
 */
import { expect } from 'bun:test';

import { boolean, constantFrom, integer, record } from 'fast-check';

import { MAX_SIDE, MIN_SIDE, viewportSize } from '../../../src/client/addons';
import {
  fitSize,
  ratioOf,
  RATIOS,
  type Side,
} from '../../../src/client/manager/canvas/viewportSize';
import { oracle } from '../oracle';

type Kept = { w: number; h: number; side: Side; ratio: string };

const side = integer({ min: -50, max: 12_000 });

oracle({
  law: 'for every size, the global that is written gives that size back, rotated or not',
  authority: "Storybook 11's viewport (resize in useViewport.ts, resolveViewport.ts)",
  inputs: record({ w: side, h: side, isRotated: boolean() }),
  edges: [
    { w: 40, h: 9999, isRotated: true },
    { w: 0, h: 10_000, isRotated: false },
  ],
  check: async ({ w, h, isRotated }) => {
    const within = (n: number): number => Math.min(9999, Math.max(40, n));
    const size = fitSize({ w, h }, 'both');
    const value = isRotated ? `${size.h}-${size.w}` : `${size.w}-${size.h}`;
    expect(viewportSize({ viewport: { value, isRotated } }, {})).toEqual({
      w: within(w),
      h: within(h),
    });
  },
});

oracle<Kept>({
  law: 'for every size and side, a kept ratio holds to the pixel within the limits',
  authority: 'docs/essentials/viewport.md, "Any size"',
  inputs: record({
    w: side,
    h: side,
    side: constantFrom<Side>('w', 'h', 'both'),
    ratio: constantFrom(...RATIOS),
  }),
  edges: [
    { w: 40, h: 40, side: 'w', ratio: '21:9' },
    { w: 9999, h: 9999, side: 'h', ratio: '9:21' },
  ],
  check: async (input) => {
    const ratio = ratioOf(input.ratio);
    const { w, h } = fitSize(input, input.side, ratio);
    for (const n of [w, h]) {
      expect(n).toBeGreaterThanOrEqual(MIN_SIDE);
      expect(n).toBeLessThanOrEqual(MAX_SIDE);
    }
    // Each side is rounded once, so the other may be off by half a pixel times the ratio
    expect(Math.abs(w - h * ratio)).toBeLessThanOrEqual((1 + ratio) / 2 + 1e-9);
  },
});
