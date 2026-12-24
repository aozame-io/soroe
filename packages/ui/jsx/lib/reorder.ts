/** The order of what is moved. How a pointer is followed is in ../../drag/follow.ts. */
import { follow } from '../../drag/follow';

export { afterHold } from '../../drag/follow';

/** The gap a pointer is at: how many rows have their middle above it. */
export const gapAt = (middles: readonly number[], y: number): number =>
  middles.filter((middle) => middle < y).length;

/** The items with one of them in another place. */
export function withMoved<T>(items: readonly T[], from: number, to: number): T[] {
  const others = items.filter((_, i) => i !== from);
  return [...others.slice(0, to), ...items.slice(from, from + 1), ...others.slice(to)];
}

/**
 * Follows a pointer that went down on a handle, until it comes up. Returns what stops it. With
 * `startX`, a move to the side is a drag too: for cards that go from one column to another.
 */
export const followDrag = (
  startY: number,
  on: {
    move: (y: number, x: number) => void;
    drop: (y: number, x: number) => void;
    stop: () => void;
  },
  // Not a number: no way to the side is far enough from it
  startX = Number.NaN,
): (() => void) =>
  follow(
    { x: startX, y: startY },
    { move: ({ x, y }) => on.move(y, x), drop: ({ x, y }) => on.drop(y, x), stop: on.stop },
  );
