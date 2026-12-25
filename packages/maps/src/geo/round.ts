/**
 * A ring of an outline on a round map: the globe from outside, or the whole world on a disc. Nothing is
 * cut open at a meridian. What lies behind the globe is put on the rim, where it has no area, and a
 * shape around the place opposite the middle is drawn up to the rim.
 */
import type { Point } from './codec';
import { closedAtPole, unwrap } from './cut';
import { discOf, oppositeOf, projectionOf, type MapProjection } from './project';

type Corner = readonly [x: number, y: number];

export type RoundRing = {
  corners: Corner[];
  /** The shape goes on from this ring to the rim of the disc, not inwards from it. */
  isOutside: boolean;
};

/** Is the place inside the ring? Counts the sides of the ring that lie north of it. */
function isInside(corners: readonly Corner[], lon: number, lat: number): boolean {
  let result = false;
  corners.forEach(([x, y], at) => {
    const [nextX, nextY] = corners[(at + 1) % corners.length] ?? [x, y];
    if (x > lon !== nextX > lon && lat < y + ((lon - x) / (nextX - x)) * (nextY - y))
      result = !result;
  });
  return result;
}

/** A side longer than this on the sheet gets a corner in its middle: what is straight there is curved here. */
const LONGEST = 120;
/** Enough for a side that goes past the place opposite the middle, where every step is a long way. */
const DEEPEST = 22;

/** The ring on the disc of `projection`, with the place `center`, `tilt` in its middle. Null: not to be seen. */
export function placeOnDisc(
  ring: readonly Point[],
  projection: MapProjection,
  center: number,
  tilt: number,
): RoundRing | null {
  const disc = discOf(projection);
  const { corners: line, turns } = unwrap(ring);
  const first = line.at(0);
  if (disc === undefined || first === undefined) return null;
  const flat = projectionOf(projection, tilt);
  const corners: Corner[] = [];
  const walk = (from: Corner, to: Corner, a: Corner, b: Corner, depth: number): void => {
    if (depth < DEEPEST && (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 > LONGEST ** 2) {
      const half: Corner = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
      const middle = flat(half[0] - center, half[1]);
      walk(from, half, a, middle, depth + 1);
      walk(half, to, middle, b, depth + 1);
    } else corners.push(b);
  };
  let last = flat(first[0] - center, first[1]);
  line.forEach((corner, at) => {
    // The side that closes the ring goes back to the first corner, or on to it once around the globe
    const next = line[at + 1] ?? [first[0] + turns * 360, first[1]];
    const placed = flat(next[0] - center, next[1]);
    walk(corner, next, last, placed, 0);
    last = placed;
  });
  const isSeen = corners.some(([x, y]) => x * x + y * y < (disc.radius - 1e-6) ** 2);
  if (!isSeen) return null;
  // The place opposite the middle, in every turn that the ring may be written in
  const [oppositeLon, lat] = oppositeOf(tilt);
  const closed = turns === 0 ? line : closedAtPole(line, turns);
  let [west, east] = [Infinity, -Infinity];
  closed.forEach(([x]) => {
    [west, east] = [Math.min(west, x), Math.max(east, x)];
  });
  let isOutside = false;
  const start = Math.ceil((west - center - oppositeLon) / 360);
  // oxlint-disable-next-line no-restricted-syntax -- steps around the globe in whole turns
  for (let lon = center + oppositeLon + start * 360; lon <= east; lon += 360)
    isOutside ||= isInside(closed, lon, Math.max(-89.99, Math.min(89.99, lat)));
  return { corners, isOutside };
}

/** The rim of the disc as a part of a path. */
export function rimOf(projection: MapProjection): string {
  const radius = discOf(projection)?.radius ?? 0;
  return `M${-radius} 0a${radius} ${radius} 0 1 0 ${2 * radius} 0a${radius} ${radius} 0 1 0 ${-2 * radius} 0z`;
}
