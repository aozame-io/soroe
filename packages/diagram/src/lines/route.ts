/** The way of a line on the sheet: from what it begins at to what it ends at, through the points in between. */
import { between, distance, middle, minus, type Box, type Point } from '../canvas/geometry';
import type { End, Line } from '../model';
import type { Placed } from '../shapes/place';
import { around, type Walls } from './around';
import { fixedOn, leaves, meets, sideOf, type Way } from './edge';
import { withoutStraight, type Port } from './orthogonal';

export type Find = (id: string) => Placed | undefined;

const SIDES: readonly Way[] = ['n', 'e', 's', 'w'];
const NO_WALLS: Walls = () => [];
const HERE: Point = { x: 0, y: 0 };

type Known = { placed: Placed | undefined; end: End };

const looseAt = ({ end, placed }: Known): Point =>
  placed === undefined ? (end.point ?? HERE) : middle(placed.box);

function straight(from: Known, to: Known, via: readonly Point[]): Point[] {
  const next = via[0] ?? aim(to);
  const last = via.at(-1) ?? aim(from);
  return [tip(from, next), ...via, tip(to, last)];
}
const aim = (one: Known): Point =>
  one.placed !== undefined && one.end.at !== undefined
    ? fixedOn(one.placed, one.end.at)
    : looseAt(one);
const tip = (one: Known, towards: Point): Point =>
  one.placed === undefined || one.end.at !== undefined
    ? aim(one)
    : meets(one.placed, towards, middle(one.placed.box));

/** The box around the shape as it stands, for ways that go around it. */
function portOf(one: Known): Port {
  if (one.placed === undefined)
    return { exits: [{ point: aim(one), way: undefined }], box: undefined };
  const { placed, end } = one;
  const [north, east, south, west] = SIDES.map((way) => ({
    point: leaves(placed, middle(placed.box), way),
    way,
  }));
  const box: Box = {
    x: west?.point.x ?? 0,
    y: north?.point.y ?? 0,
    width: (east?.point.x ?? 0) - (west?.point.x ?? 0),
    height: (south?.point.y ?? 0) - (north?.point.y ?? 0),
  };
  // A message leaves a lifeline to either side, from any height
  if (
    placed.shape.shape === 'umlLifeline' &&
    end.at !== undefined &&
    end.at.y > 0 &&
    end.at.y < 1
  ) {
    const point = fixedOn(placed, end.at);
    return {
      exits: [
        { point, way: 'e' },
        { point, way: 'w' },
      ],
      box,
    };
  }
  return end.at === undefined
    ? { exits: [north, east, south, west].flatMap((exit) => exit ?? []), box }
    : { exits: [{ point: fixedOn(placed, end.at), way: sideOf(placed, end.at) }], box };
}

const free = (point: Point): Port => ({ exits: [{ point, way: undefined }], box: undefined });

/** Which way a line goes on after a point, so that the next piece does not turn back over it. */
function onwards(points: readonly Point[]): Way | undefined {
  const [a, b] = [points.at(-2), points.at(-1)];
  if (a === undefined || b === undefined) return undefined;
  const by = minus(b, a);
  if (Math.abs(by.x) > Math.abs(by.y)) return by.x > 0 ? 'e' : 'w';
  return by.y > 0 ? 's' : 'n';
}

function squared(from: Known, to: Known, via: readonly Point[], walls: Walls): Point[] {
  const stops = [...via.map(free), portOf(to)];
  const points: Point[] = [];
  let port = portOf(from);
  for (const stop of stops) {
    const piece = around(port, stop, walls);
    points.push(...piece.slice(points.length === 0 ? 0 : 1));
    const [last] = stop.exits;
    if (last !== undefined) {
      const way = onwards(piece);
      port = { exits: [{ point: last.point, way }], box: undefined };
    }
  }
  return withoutStraight(points);
}

/** A loop beside a shape, for a line that comes back to where it began. */
function looped(placed: Placed): Point[] {
  const { box } = placed;
  const right = box.x + box.width;
  const [high, low] = [box.y + box.height * 0.25, box.y + box.height * 0.75];
  const out = right + Math.max(20, Math.min(40, box.width / 2));
  const center = middle(box);
  return [
    meets(placed, { x: out, y: high }, { x: center.x, y: high }),
    { x: out, y: high },
    { x: out, y: low },
    meets(placed, { x: out, y: low }, { x: center.x, y: low }),
  ];
}

/** `walls` is what the line goes around; left out, it goes across what is in between. */
export function routeOf(line: Line, find: Find, walls: Walls = NO_WALLS): Point[] {
  const known = (end: End): Known => ({
    end,
    placed: end.thing === undefined ? undefined : find(end.thing),
  });
  const [from, to] = [known(line.from), known(line.to)];
  const isLoose = line.via.length === 0 && line.from.at === undefined && line.to.at === undefined;
  if (from.placed !== undefined && from.placed === to.placed && isLoose) return looped(from.placed);
  return line.route === 'straight'
    ? straight(from, to, line.via)
    : squared(from, to, line.via, walls);
}

const lengthOf = (points: readonly Point[]): number =>
  points.reduce(
    (sum, point, i) => sum + (i === 0 ? 0 : distance(point, points[i - 1] ?? point)),
    0,
  );

/** The point at a part of the way, from 0 to 1, and the way it goes there. */
export function pointAlong(points: readonly Point[], part: number): { point: Point; to: Point } {
  let left = lengthOf(points) * Math.min(1, Math.max(0, part));
  for (let i = 1; i < points.length; i += 1) {
    const [a, b] = [points[i - 1] ?? HERE, points[i] ?? HERE];
    const long = distance(a, b);
    if (long > 0 && (left <= long || i === points.length - 1))
      return {
        point: between(a, b, Math.min(1, left / long)),
        to: { x: (b.x - a.x) / long, y: (b.y - a.y) / long },
      };
    left -= long;
  }
  return { point: points[0] ?? HERE, to: { x: 1, y: 0 } };
}

/** Where a text of the line stands: along it from -1 to 1, and `y` beside it. */
export function besideLine(points: readonly Point[], { x, y }: Point): Point {
  const { point, to } = pointAlong(points, (x + 1) / 2);
  return { x: point.x + to.y * y, y: point.y - to.x * y };
}
