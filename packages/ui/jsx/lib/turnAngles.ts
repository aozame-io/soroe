/** The angles of a card that is turned by hand: only sums, nothing of a page. */

/** Degrees. `x` tips it: more than 0 faces up. `y` turns it: more than 0 faces right. */
export type Angle = { x: number; y: number };
export type Side = 'front' | 'back';

/** Half a turn for a pull across the whole width: what is under the finger stays about there. */
const HALF = 180;
/** It gives less and less towards this, as something on a spring does. */
const MOST_TIPPED = 55;
/** How far a card without a back turns. Beyond, one would look for it. */
const MOST_TURNED = 65;
/** How far ahead a flick looks, in seconds. */
const AHEAD = 0.32;
/** A hard flick spins it once around, not more. */
const MOST_HALVES = 2;
/** How far it leans towards the pointer that is over it. */
const LEAN = 11;

/** As far as it was pulled at first, then less and less, and never beyond `most`. */
const giving = (n: number, most: number): number => most * Math.tanh(n / most);

/** The way back from `giving`: how far it was pulled to be there. */
const pulledTo = (n: number, most: number): number =>
  most * Math.atanh(Math.max(-0.98, Math.min(0.98, n / most)));

/** The angle after a pull of so many px from `start`, on a card that is so wide. */
export function pulled(
  start: Angle,
  { dx, dy }: { dx: number; dy: number },
  width: number,
  hasBack: boolean,
): Angle {
  const perPx = HALF / Math.max(width, 1);
  const y = dx * perPx;
  return {
    x: giving(pulledTo(start.x, MOST_TIPPED) - dy * perPx, MOST_TIPPED),
    y: hasBack ? start.y + y : giving(pulledTo(start.y, MOST_TURNED) + y, MOST_TURNED),
  };
}

/** Which side is seen at this turn. */
export const sideAt = (y: number): Side => (Math.round(y / HALF) % 2 === 0 ? 'front' : 'back');

/** The turn it comes to rest at: with the nearest side to the front, or the next one after a flick. */
export function restAt(y: number, speed: number, hasBack: boolean): number {
  if (!hasBack) return 0;
  const from = Math.round(y / HALF);
  const to = Math.round((y + speed * AHEAD) / HALF);
  return Math.max(from - MOST_HALVES, Math.min(from + MOST_HALVES, to)) * HALF;
}

/** How it leans under a pointer at a place of it, from -1 to 1 across: as if pressed down there. */
export const leanTo = (place: { x: number; y: number }): Angle => ({
  x: -place.y * LEAN,
  y: place.x * LEAN,
});

/** What the light does at an angle. */
export type Light = {
  /** Where the shine is on the side that is seen: 0 in the middle, 1 at its end or its bottom. */
  x: number;
  y: number;
  /** How dark the side is, from 0 to 1: it is turned away from the lamp. */
  shade: number;
  /** How far it is turned at all, from 0 to 1. */
  turned: number;
};

const rad = (degrees: number): number => (degrees * Math.PI) / HALF;
/** The lamp is in front, above, and a little to the left. */
const LAMP = { x: -0.25, y: 0.45, z: 0.86 };

export function lightAt({ x, y }: Angle): Light {
  // Both sides are lit alike: from the side that is seen, -90 to 90
  const turn = y - Math.round(y / HALF) * HALF;
  const facing = {
    x: Math.sin(rad(turn)) * Math.cos(rad(x)),
    y: Math.sin(rad(x)),
    z: Math.cos(rad(turn)) * Math.cos(rad(x)),
  };
  const lit = facing.x * LAMP.x + facing.y * LAMP.y + facing.z * LAMP.z;
  return {
    x: Math.sin(rad(turn)) * 1.6,
    y: -Math.sin(rad(x)) * 1.6,
    // As it lies at rest nothing is dark
    shade: Math.min(0.5, Math.max(0, (LAMP.z - lit) * 0.7)),
    turned: Math.min(1, Math.hypot(turn, x) / 40),
  };
}
