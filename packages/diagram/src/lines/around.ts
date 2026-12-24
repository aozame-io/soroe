/** The way of a line that goes around the shapes in between. The search itself is done in Rust: `engine/src/around.rs`. */
import { boxAround, boxFrom, grow, type Box, type Point } from '../canvas/geometry';
import { calculated } from '../engine/engine';
import type { Way } from './edge';
import { orthogonal, withoutStraight, type Port } from './orthogonal';

/** The boxes that a line must not cross, of those that reach into a part of the sheet: the same objects every time. */
export type Walls = (within: Box) => readonly Box[];

/** How far a line stays away from a shape that it goes around, and how far where there is no room for that. */
const AWAY = 10;
const CLOSE = 2;
/** How often a way is looked for anew because it met a shape further away. */
const TRIES = 100;

const NUMBERS: Readonly<Record<Way, number>> = { n: 0, e: 1, s: 2, w: 3 };
/** To each side. */
const ANY = 4;

const edgesOf = ({ x, y, width, height }: Box): number[] => [x, y, x + width, y + height];

function portNumbers({ exits, box }: Port): number[] {
  return [
    exits.length,
    ...exits.flatMap(({ point, way }) => [
      point.x,
      point.y,
      way === undefined ? ANY : NUMBERS[way],
    ]),
    ...(box === undefined ? [0, 0, 0, 0, 0] : [1, ...edgesOf(box)]),
  ];
}

const placeOf = ({ box, exits }: Port): Box | undefined =>
  box ?? boxAround(exits.map(({ point }) => point));

/** How much room there is between two boxes; less than 0 where they lie on each other. */
const gap = (a: Box, b: Box): number =>
  Math.max(a.x - b.x - b.width, b.x - a.x - a.width, a.y - b.y - b.height, b.y - a.y - a.height);

function wayBetween(
  from: Port,
  to: Port,
  walls: readonly Box[],
  away: number,
): Point[] | undefined {
  const ends = [placeOf(from), placeOf(to)].flatMap((box) => box ?? []);
  const numbers = [...portNumbers(from), ...portNumbers(to), walls.length];
  for (const wall of walls) {
    // Beside an end, half of the room is left to the line
    const room = Math.min(away, ...ends.map((end) => gap(end, wall) / 2));
    numbers.push(...edgesOf(grow(wall, Math.max(0, room))));
  }
  const found = calculated('around', numbers);
  if (found === undefined) return undefined;
  const points: Point[] = [];
  for (let i = 0; i + 1 < found.length; i += 2)
    points.push({ x: found[i] ?? 0, y: found[i + 1] ?? 0 });
  return withoutStraight(points);
}

/**
 * The points of the way from one end to the other, both among them. Without a way around it goes across the shapes.
 *
 * The shapes that are met are added one try after another, beginning with none: a way that is the best around some of
 * them, and meets no other, is the best around all. So a line hangs only on the shapes beside the ways it tried, and the
 * others may move about while it stays as it is.
 */
export function around(from: Port, to: Port, walls: Walls): Point[] {
  const known = new Set<Box>();
  for (let i = 0; i < TRIES; i += 1) {
    const now = [...known];
    const way = wayBetween(from, to, now, AWAY) ?? wayBetween(from, to, now, CLOSE);
    if (way === undefined) break;
    const met = way
      .slice(1)
      .flatMap((point, at) => walls(grow(boxFrom(way[at] ?? point, point), AWAY)))
      .filter((box) => !known.has(box));
    if (met.length === 0) return way;
    for (const box of met) known.add(box);
  }
  return orthogonal(from, to);
}
