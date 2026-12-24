/** What a line has to go around: the shapes of the page, found by where they are. */
import {
  boxAround,
  holds,
  holdsBox,
  overlaps,
  sameBox,
  type Box,
  type Point,
} from '../canvas/geometry';
import type { Line } from '../model';
import { around as outersOf, cornersOn, type Family, type Placed } from '../shapes/place';
import type { Walls } from './around';

/** A shape in the way, with the box around it as it stands. */
type Obstacle = { readonly placed: Placed; readonly box: Box; readonly order: number };

export type Obstacles = {
  /** Those that reach into the box, in the order of the page. */
  readonly within: (box: Box) => readonly Obstacle[];
  readonly family: Family;
};

/** A line over them is meant: messages go across lifelines, and a group is only what lies in it. */
const OPEN: ReadonlySet<string> = new Set(['group', 'umlLifeline']);
/** The side of a square of the sheet; each keeps a list of what reaches into it. */
const SQUARE = 256;
/** A box over more squares than this is not put in them, or looked up by them: there could be millions. */
const MANY = 1024;

/** The names of the squares that the box reaches into, or none where they are too many. */
function squaresOf({ x, y, width, height }: Box): readonly string[] | undefined {
  const [left, top] = [Math.floor(x / SQUARE), Math.floor(y / SQUARE)];
  const across = Math.floor((x + width) / SQUARE) - left + 1;
  const down = Math.floor((y + height) / SQUARE) - top + 1;
  if (across * down > MANY) return undefined;
  const names: string[] = [];
  for (let i = 0; i < across; i += 1)
    for (let j = 0; j < down; j += 1) names.push(`${String(left + i)} ${String(top + j)}`);
  return names;
}

export function obstaclesOf(family: Family, places: Iterable<Placed>): Obstacles {
  const squares = new Map<string, Obstacle[]>();
  const all: Obstacle[] = [];
  /** Those over too many squares, looked at for every box. */
  const wide: Obstacle[] = [];
  for (const placed of places) {
    if (OPEN.has(placed.shape.shape)) continue;
    const box = placed.rotation === 0 ? placed.box : boxAround(cornersOn(placed));
    if (box === undefined) continue;
    const one = { placed, box, order: all.length };
    all.push(one);
    const names = squaresOf(box);
    if (names === undefined) wide.push(one);
    for (const name of names ?? []) {
      const list = squares.get(name);
      if (list === undefined) squares.set(name, [one]);
      else list.push(one);
    }
  }
  return {
    family,
    within(box) {
      const names = squaresOf(box);
      if (names === undefined) return all.filter((one) => overlaps(one.box, box));
      const near = [...wide, ...names.flatMap((name) => squares.get(name) ?? [])];
      const found = new Set(near.filter((one) => overlaps(one.box, box)));
      return [...found].toSorted((a, b) => a.order - b.order);
    },
  };
}

/** What a line asked about the page, and what it was told: while the answers are the same, so is its way. */
export type Asked = { readonly within: Box; readonly found: readonly Obstacle[] };
type Asking = { readonly walls: Walls; readonly asked: Asked[] };
type Ends = readonly (Placed | Point | undefined)[];

const shifted = (box: Box, by: Point): Box => ({ ...box, x: box.x + by.x, y: box.y + by.y });
const isPlaced = (end: Placed | Point): end is Placed => 'shape' in end;

/** What is in the way of one line: not what it ends at, nor what those lie in or what lies in them. */
function finder({ family, within }: Obstacles, line: Line, ends: Ends): (box: Box) => Obstacle[] {
  const shapes = ends.flatMap((end) => (end !== undefined && isPlaced(end) ? [end] : []));
  const own = new Set(shapes.map(({ shape }) => shape.id));
  const holders = new Set(
    [line, ...shapes.map(({ shape }) => shape)].flatMap((one) =>
      outersOf(family, one).map(({ id }) => id),
    ),
  );
  const isInWay = ({ placed, box }: Obstacle): boolean =>
    !own.has(placed.shape.id) &&
    !holders.has(placed.shape.id) &&
    // In something that is itself in the way, it need not be looked at
    outersOf(family, placed.shape).every(
      (outer) => outer.kind !== 'shape' || holders.has(outer.id) || OPEN.has(outer.shape),
    ) &&
    // A sheet behind an end is no wall
    !ends.some((end) => {
      if (end === undefined) return false;
      return isPlaced(end) ? holdsBox(box, end.box) : holds(box, end);
    });
  return (box) => within(box).filter(isInWay);
}

/** The walls for one line, which writes down what it asks. */
export function askingFor(obstacles: Obstacles, line: Line, ends: Ends): Asking {
  const find = finder(obstacles, line, ends);
  const asked: Asked[] = [];
  return {
    asked,
    walls(box) {
      const found = find(box);
      asked.push({ within: box, found });
      return found.map((one) => one.box);
    },
  };
}

/** The same answers, for a page that moved by so much as a whole. */
export const movedAnswers = (asked: readonly Asked[], by: Point): readonly Asked[] =>
  asked.map(({ within, found }) => ({
    within: shifted(within, by),
    found: found.map((one) => ({ ...one, box: shifted(one.box, by) })),
  }));

/**
 * What the line would be told now, where all that it asked is moved by as much as the line itself. None when the page
 * answers otherwise, and the way has to be looked for anew.
 */
export function askedAgain(
  obstacles: Obstacles,
  line: Line,
  { ends, asked, by }: { ends: Ends; asked: readonly Asked[]; by: Point },
): Asked[] | undefined {
  const find = finder(obstacles, line, ends);
  const again: Asked[] = [];
  for (const { within, found } of asked) {
    const moved = shifted(within, by);
    const now = find(moved);
    const isAlike =
      now.length === found.length &&
      now.every(({ placed, box }, i) => {
        const was = found[i];
        return (
          was !== undefined &&
          was.placed.shape.id === placed.shape.id &&
          sameBox(shifted(was.box, by), box)
        );
      });
    if (!isAlike) return undefined;
    again.push({ within: moved, found: now });
  }
  return again;
}
