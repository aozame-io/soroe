/** A value on a spring: what a card that was let go swings back with. Only sums, nothing of a page. */

/** Where a value is, and how fast it goes, per second. */
export type Moving = { at: number; speed: number };

/** `pull` is how strongly it is drawn to its goal, `brake` how soon it stops swinging. */
export type Spring = { pull: number; brake: number };

/** Small steps, so that a slow screen swings as a fast one does. */
const STEP = 1 / 240;
/** A page that was not seen for a while goes on from where it was, not from far beyond. */
const LONGEST = 1 / 15;

/** Where it is after so many seconds on its way to `goal`. */
export function swing(
  from: Moving,
  goal: number,
  { pull, brake }: Spring,
  seconds: number,
): Moving {
  let { at, speed } = from;
  // oxlint-disable-next-line no-restricted-syntax -- each step moves on from where the one before ended
  for (let left = Math.min(seconds, LONGEST); left > 0; left -= STEP) {
    const step = Math.min(left, STEP);
    speed += (pull * (goal - at) - brake * speed) * step;
    at += speed * step;
  }
  return { at, speed };
}

/** Whether it has arrived, for something that is seen as still when it is off by less than `near`. */
export const hasArrived = ({ at, speed }: Moving, goal: number, near: number): boolean =>
  Math.abs(goal - at) < near && Math.abs(speed) < near * 10;
