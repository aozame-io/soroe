/**
 * The card of a guide never covers what it explains while there is room beside it, and is never out
 * of the window. The expected answer looks at the four strips around the target, not at the order in
 * which the code tries them.
 *
 *   a button at the top, a wide window   → below it
 *   a sidebar as tall as the window      → beside it
 *   a list that fills the window         → over it, inside the window
 */
import { expect } from 'bun:test';

import { boolean, constantFrom, integer, record } from 'fast-check';

import { placeGuide, type Box, type GuideSide } from '../../../packages/ui/jsx/lib/guidePlace';
import { oracle } from '../oracle';

type Size = { width: number; height: number };
/** The least space between the card and the target, and between the card and the window. */
const GAP = 12;
const EDGE = 8;

type Case = { room: Size; card: Size; target: Box; side: GuideSide | undefined; isRtl: boolean };

const size = (min: number, max: number) =>
  record({ width: integer({ min, max }), height: integer({ min, max }) });
const inputs = record({
  room: size(340, 2000),
  card: record({ width: integer({ min: 40, max: 320 }), height: integer({ min: 40, max: 320 }) }),
  target: record({
    left: integer({ min: -500, max: 2200 }),
    top: integer({ min: -500, max: 2200 }),
    width: integer({ min: 1, max: 2000 }),
    height: integer({ min: 1, max: 3000 }),
  }),
  side: constantFrom<GuideSide | undefined>('above', 'below', 'start', 'end', undefined),
  isRtl: boolean(),
});

oracle<Case>({
  law: 'For every target and window, the card of a guide is in the window, and beside the target if it fits there',
  authority: 'docs/ui/components/guides.md: "never over it while there is room"',
  inputs,
  edges: [
    {
      room: { width: 390, height: 700 },
      card: { width: 320, height: 200 },
      target: { left: 0, top: 0, width: 390, height: 700 },
      side: undefined,
      isRtl: false,
    },
    {
      room: { width: 900, height: 600 },
      card: { width: 320, height: 200 },
      target: { left: 0, top: 0, width: 200, height: 600 },
      side: 'above',
      isRtl: true,
    },
  ],
  check: ({ room, card, target, side, isRtl }) => {
    const { left, top } = placeGuide(target, card, room, { side, isRtl });
    expect(left).toBeGreaterThanOrEqual(EDGE);
    expect(top).toBeGreaterThanOrEqual(EDGE);
    expect(left + card.width).toBeLessThanOrEqual(room.width - EDGE);
    expect(top + card.height).toBeLessThanOrEqual(room.height - EDGE);
    const right = target.left + target.width;
    const bottom = target.top + target.height;
    // How long each strip is, from the target to the window, and no longer than the window
    const across = Math.max(target.left, room.width - right);
    const down = Math.max(target.top, room.height - bottom);
    const isOutside =
      right < 0 || bottom < 0 || target.left > room.width || target.top > room.height;
    const fits =
      !isOutside && (across >= card.width + GAP + EDGE || down >= card.height + GAP + EDGE);
    const covers =
      left < right &&
      left + card.width > target.left &&
      top < bottom &&
      top + card.height > target.top;
    if (fits) expect(covers).toBe(false);
    return Promise.resolve();
  },
});
