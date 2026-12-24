/** Bending the way of a line by hand: the places it can be taken by, and the points it then goes through. */
import { awayFrom, between, distance, minus, type Point } from '../canvas/geometry';
import type { Line, Page, Thing } from '../model';
import { withoutStraight } from './orthogonal';
import { besideLine } from './route';

export type Bend = {
  /**
   * `corner`: a point that the line goes through. `new`: the middle of a straight piece, which becomes one.
   * `piece`: a piece of a line with right angles, which moves across.
   */
  readonly kind: 'corner' | 'new' | 'piece';
  /** Which point of the way, or the one that the piece begins at. */
  readonly index: number;
  readonly point: Point;
  /** The way a piece moves. */
  readonly along?: 'x' | 'y';
};

/** Where the line can be taken by, with its way on the sheet. */
export function bendsOf(line: Line, points: readonly Point[]): Bend[] {
  const pieces = points.slice(1).map((to, index): Bend => {
    const from = points[index] ?? to;
    const point = between(from, to);
    return line.route === 'straight'
      ? { kind: 'new', index, point }
      : { kind: 'piece', index, point, along: from.x === to.x ? 'x' : 'y' };
  });
  if (line.route !== 'straight') return pieces;
  const corners = points
    .slice(1, -1)
    .map((point, i): Bend => ({ kind: 'corner', index: i + 1, point }));
  return [...pieces, ...corners];
}

function movedPiece(points: readonly Point[], { index, point, along }: Bend, to: Point): Point[] {
  const put = (one: Point): Point => (along === 'x' ? { ...one, x: to.x } : { ...one, y: to.y });
  const last = points.length - 2;
  const corners = points.map((one, i) => (i === index || i === index + 1 ? put(one) : one));
  const middle = put(point);
  // At a shape the line still has to find its way out: the piece is held by its middle there
  const way = [
    ...corners.slice(1, index + 1),
    ...(index === 0 || index === last ? [middle] : []),
    ...corners.slice(index + 1, -1),
  ];
  // Not with the ends: a point that is in line with one of them still holds the line there
  return withoutStraight(way);
}

/** The points a line goes through once it is taken by one of its places to another one. */
export function bentTo(points: readonly Point[], bend: Bend, to: Point): Point[] {
  if (bend.kind === 'piece') return movedPiece(points, bend, to);
  return [
    ...points.slice(1, bend.kind === 'new' ? bend.index + 1 : bend.index),
    to,
    ...points.slice(bend.index + 1, -1),
  ];
}
/** The points without the one that the place is at. */
export const withoutBend = (points: readonly Point[], { kind, index }: Bend): Point[] =>
  points.slice(1, -1).filter((_, i) => kind !== 'corner' || i !== index - 1);

const HERE: Point = { x: 0, y: 0 };

/** How far a point is from the nearest place on the way. */
export const awayFromWay = (points: readonly Point[], from: Point): number =>
  Math.min(...points.slice(1).map((end, i) => awayFrom(from, points[i] ?? end, end)));

/** What puts the middle of the text of a line at a point: its place along the line, how far beside, and the rest. */
export function textPlace(
  points: readonly Point[],
  to: Point,
  near: number,
): Pick<Line, 'textAt' | 'textBy'> {
  const long = points.map((point, i) => (i === 0 ? 0 : distance(point, points[i - 1] ?? point)));
  const all = long.reduce((sum, one) => sum + one, 0);
  let best = { away: Infinity, part: 0.5, beside: 0 };
  let done = 0;
  for (let i = 1; i < points.length; i += 1) {
    const [a, b, size] = [points[i - 1] ?? HERE, points[i] ?? HERE, long[i] ?? 0];
    if (size === 0) continue;
    const way = { x: (b.x - a.x) / size, y: (b.y - a.y) / size };
    const by = minus(to, a);
    const on = Math.min(size, Math.max(0, by.x * way.x + by.y * way.y));
    const away = distance(to, { x: a.x + way.x * on, y: a.y + way.y * on });
    if (away < best.away)
      best = {
        away,
        part: (done + on) / all,
        // At a corner “beside” would be another way for each of the two pieces
        beside:
          (on === 0 && i > 1) || (on === size && i < points.length - 1)
            ? 0
            : by.x * way.y - by.y * way.x,
      };
    done += size;
  }
  const isInMiddle = Math.abs(best.part - 0.5) * all < near;
  const textAt = {
    x: isInMiddle ? 0 : best.part * 2 - 1,
    y: Math.abs(best.beside) < near ? 0 : best.beside,
  };
  const rest = minus(to, besideLine(points, textAt));
  const isOn = isInMiddle || best.away < near || Math.hypot(rest.x, rest.y) < 0.5;
  return { textAt, textBy: isOn ? HERE : rest };
}

/** A place along a line and beside it, counted from the other end. */
const otherWay = ({ x, y }: Point): Point => ({ x: -x + 0, y: -y + 0 });
/** The same line, seen from its other end. */
const fromOtherEnd = (line: Line): Line => ({
  ...line,
  from: line.to,
  to: line.from,
  start: line.end,
  end: line.start,
  via: line.via.toReversed(),
  textAt: otherWay(line.textAt),
});

/** Turns the lines around. What stands on them is counted along the line, so it is counted anew to stay there. */
export function turnedAround(page: Page, ids: readonly string[]): Page {
  const lines = new Set(ids);
  const things = page.things.map((thing): Thing => {
    if (thing.kind === 'line') return lines.has(thing.id) ? fromOtherEnd(thing) : thing;
    const isOn = thing.kind === 'shape' && thing.parent !== undefined && lines.has(thing.parent);
    return isOn && thing.placed !== undefined
      ? { ...thing, placed: otherWay(thing.placed) }
      : thing;
  });
  return { ...page, things };
}
