/**
 * A card that is turned by hand never ends up lying askew, whatever the hand did: however far it was
 * pulled and however fast it was let go, it comes to rest with one side to the front.
 *
 * The expected answer needs none of the sums: flat is a whole number of half turns.
 */
import { expect } from 'bun:test';

import { boolean, double, record } from 'fast-check';

import { swing, type Moving } from '../../../packages/ui/jsx/lib/spring';
import { pulled, restAt } from '../../../packages/ui/jsx/lib/turnAngles';
import { range } from '../../range';
import { oracle } from '../oracle';

type Throw = {
  dx: number;
  dy: number;
  /** When it is let go, in degrees per second. */
  speed: number;
  width: number;
  hasBack: boolean;
  /** How long a frame of this screen is, in seconds. */
  frame: number;
};

const between = (min: number, max: number) => double({ min, max, noNaN: true });

oracle<Throw>({
  law: 'however a card is thrown, it comes to rest with one side flat to the front',
  authority: 'docs/ui/components/cards.md: "it comes to rest with one side to the front"',
  inputs: record({
    dx: between(-3000, 3000),
    dy: between(-3000, 3000),
    speed: between(-20_000, 20_000),
    width: between(40, 800),
    hasBack: boolean(),
    frame: between(0.002, 0.2),
  }),
  edges: [
    { dx: 0, dy: 0, speed: 0, width: 352, hasBack: true, frame: 1 / 60 },
    // Exactly on its edge, where both sides are as near
    { dx: 100, dy: 0, speed: 0, width: 200, hasBack: true, frame: 1 / 60 },
    { dx: -100, dy: 0, speed: 0, width: 200, hasBack: true, frame: 1 / 60 },
    // Not laid out yet
    { dx: 10, dy: 10, speed: 500, width: 0, hasBack: true, frame: 1 / 60 },
    { dx: 9e5, dy: -9e5, speed: 1e5, width: 352, hasBack: false, frame: 1 },
  ],
  check: async ({ dx, dy, speed, width, hasBack, frame }) => {
    const held = pulled({ x: 0, y: 0 }, { dx, dy }, width, hasBack);
    // Never so far that nothing of it is seen
    expect(Math.abs(held.x)).toBeLessThan(90);
    if (!hasBack) expect(Math.abs(held.y)).toBeLessThan(90);
    const goal = restAt(held.y, speed, hasBack);
    expect(Math.abs(goal % 180)).toBe(0);
    if (!hasBack) expect(goal).toBe(0);
    // At most one whole turn more than where it was let go
    expect(Math.abs(goal - held.y)).toBeLessThanOrEqual(360 + 90 + 1e-6);
    let y: Moving = { at: held.y, speed };
    range(0, 600).forEach(() => {
      y = swing(y, goal, { pull: 110, brake: 13 }, Math.max(frame, 1 / 60));
    });
    expect(Math.abs(y.at - goal)).toBeLessThan(0.01);
    await Promise.resolve();
  },
});
