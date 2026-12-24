/**
 * The way of a line that goes only across and down. The lines of the two boxes and the ways between them make a small
 * grid; the way over it with the fewest corners, and then the shortest, is taken. A corner costs as much as a long detour, so a
 * line looks as a person would draw it.
 */
import { grow, type Box, type Point } from '../canvas/geometry';
import { wayOf, type Way } from './edge';
import { heap } from './heap';

/** One end of the way: the point it is at, the sides it may leave by, and the box it must not cross. */
export type Port = {
  readonly exits: readonly { readonly point: Point; readonly way: Way | undefined }[];
  readonly box: Box | undefined;
};

/** How far a line goes straight before its first corner. */
const JETTY = 20;
const CORNER = 1000;
/** What each pixel costs that is missing between a corner and a box. */
const CROWDED = 3;

const between = (a: number, b: number): number => (a + b) / 2;

/** All places where a line may turn, on one axis. */
function lanes(ports: readonly Port[], axis: 'x' | 'y', length: 'width' | 'height'): number[] {
  const found: number[] = [];
  /** Those beside a box, which are left out where they would run close along the other one. */
  const beside: number[] = [];
  const edges: [number, number][] = [];
  for (const { exits, box } of ports) {
    for (const { point, way } of exits) {
      found.push(point[axis]);
      if (way !== undefined) beside.push(point[axis] + wayOf(way)[axis] * JETTY);
    }
    if (box === undefined) continue;
    edges.push([box[axis], box[axis] + box[length]]);
    beside.push(box[axis] - JETTY, box[axis] + box[length] + JETTY);
  }
  const [a, b] = edges;
  if (a !== undefined && b !== undefined) {
    // In the middle of the gap between the two boxes
    if (a[1] < b[0]) found.push(between(a[1], b[0]));
    if (b[1] < a[0]) found.push(between(b[1], a[0]));
  } else {
    const [p, q] = ports.map((port) => port.exits[0]?.point[axis]);
    if (p !== undefined && q !== undefined) found.push(between(p, q));
  }
  const isClose = (lane: number): boolean =>
    edges.some(
      ([low, high]) => (lane < low && lane > low - JETTY) || (lane > high && lane < high + JETTY),
    );
  found.push(...beside.filter((lane) => !isClose(lane)));
  return [...new Set(found)].toSorted((x, y) => x - y);
}

const WAYS: readonly Way[] = ['n', 'e', 's', 'w'];
const BACK: Readonly<Record<Way, Way>> = { n: 's', s: 'n', e: 'w', w: 'e' };

/** Whether the straight piece goes through the box, which is the inside of a shape. */
function crosses(box: Box, a: Point, b: Point): boolean {
  const { x, y, width, height } = box;
  return (
    Math.max(a.x, b.x) > x &&
    Math.min(a.x, b.x) < x + width &&
    Math.max(a.y, b.y) > y &&
    Math.min(a.y, b.y) < y + height
  );
}

const isWithin = (box: Box, { x, y }: Point): boolean =>
  x > box.x + 0.5 && x < box.x + box.width - 0.5 && y > box.y + 0.5 && y < box.y + box.height - 0.5;
const isSame = (a: Point, b: Point): boolean => a.x === b.x && a.y === b.y;

type Spot = { readonly i: number; readonly j: number; readonly way: Way | undefined };
type Known = { cost: number; before: number | undefined; spot: Spot };

/** The points of the way from one end to the other, both among them. */
export function orthogonal(from: Port, to: Port): Point[] {
  const xs = lanes([from, to], 'x', 'width');
  const ys = lanes([from, to], 'y', 'height');
  const boxes = [from.box, to.box].flatMap((box) => box ?? []);
  const walls = [from, to].flatMap(({ box, exits }) =>
    box === undefined
      ? []
      : [{ box: grow(box, -0.5), doors: exits.filter(({ point }) => isWithin(box, point)) }],
  );
  /** Through a shape there is no way, save to a place that itself lies inside. */
  const isBlocked = (a: Point, b: Point): boolean =>
    walls.some(
      ({ box, doors }) =>
        crosses(box, a, b) && !doors.some(({ point }) => isSame(point, a) || isSame(point, b)),
    );
  const pointAt = ({ i, j }: Pick<Spot, 'i' | 'j'>): Point => ({ x: xs[i] ?? 0, y: ys[j] ?? 0 });
  const idOf = ({ i, j, way }: Spot): number =>
    (i * ys.length + j) * 5 + (way === undefined ? 4 : WAYS.indexOf(way));
  const known = new Map<number, Known>();
  /** The least that the way from there still costs: the places that may be cheapest in all are gone on from first. */
  const least = ({ x, y }: Point): number =>
    Math.min(
      ...to.exits.map(({ point }) => {
        const [wide, high] = [Math.abs(point.x - x), Math.abs(point.y - y)];
        return wide + high + (wide > 0 && high > 0 ? CORNER : 0);
      }),
    );
  const open = heap<{ id: number; now: Known }>();
  const reach = (spot: Spot, cost: number, before: number | undefined): void => {
    const id = idOf(spot);
    const was = known.get(id);
    if (was !== undefined && cost >= was.cost) return;
    const now = { cost, before, spot };
    known.set(id, now);
    open.put(cost + least(pointAt(spot)), { id, now });
  };
  const spotOf = (point: Point, way: Way | undefined): Spot => ({
    i: xs.indexOf(point.x),
    j: ys.indexOf(point.y),
    way,
  });
  for (const { point, way } of from.exits) reach(spotOf(point, way), 0, undefined);
  /** What it costs to come in: the last piece must go into the shape, not along it. */
  const arrival = (spot: Spot): number | undefined => {
    const point = pointAt(spot);
    for (const exit of to.exits) {
      if (exit.point.x !== point.x || exit.point.y !== point.y) continue;
      if (exit.way === undefined || spot.way === undefined || BACK[exit.way] === spot.way) return 0;
    }
    return undefined;
  };

  for (;;) {
    const next = open.take();
    if (next === undefined) return straightOut(from, to);
    const { id, now } = next.value;
    // A cheaper way to the same place was found meanwhile
    if (known.get(id) !== now) continue;
    if (arrival(now.spot) !== undefined) return corners(known, id, pointAt);
    const here = pointAt(now.spot);
    for (const way of WAYS) {
      if (now.spot.way !== undefined && BACK[now.spot.way] === way) continue;
      const step = wayOf(way);
      const spot: Spot = { i: now.spot.i + step.x, j: now.spot.j + step.y, way };
      if (spot.i < 0 || spot.j < 0 || spot.i >= xs.length || spot.j >= ys.length) continue;
      const there = pointAt(spot);
      if (isBlocked(here, there)) continue;
      const long = Math.abs(there.x - here.x) + Math.abs(there.y - here.y);
      const isTurn = now.spot.way !== undefined && now.spot.way !== way;
      // A line does not turn right where it leaves a shape
      const isTight = isTurn && now.before === undefined ? CORNER : 0;
      // Of two ways as good, the one whose corner is in the middle of the gap
      reach(
        spot,
        now.cost + long + (isTurn ? CORNER : 0) + isTight + bias(xs, ys, now.spot, isTurn, boxes),
        id,
      );
    }
  }
}

/**
 * A little for a corner that is close to a box, so that the middle between two is taken. And more for one that is
 * closer than a line should go straight before it, where there would be no room for an arrow.
 */
function bias(
  xs: readonly number[],
  ys: readonly number[],
  { i, j }: Spot,
  isTurn: boolean,
  boxes: readonly Box[],
): number {
  if (!isTurn) return 0;
  const point = { x: xs[i] ?? 0, y: ys[j] ?? 0 };
  const near = boxes.map((box) =>
    Math.min(
      Math.abs(point.x - box.x),
      Math.abs(point.x - box.x - box.width),
      Math.abs(point.y - box.y),
      Math.abs(point.y - box.y - box.height),
    ),
  );
  const missing = boxes.map((box) => {
    const away = Math.max(
      box.x - point.x,
      point.x - box.x - box.width,
      box.y - point.y,
      point.y - box.y - box.height,
    );
    return Math.min(JETTY, Math.max(0, JETTY - away));
  });
  return 10 / (1 + Math.min(...near, 1000)) + CROWDED * missing.reduce((sum, one) => sum + one, 0);
}

function corners(
  known: ReadonlyMap<number, Known>,
  last: number,
  pointAt: (spot: Spot) => Point,
): Point[] {
  const points: Point[] = [];
  for (let id: number | undefined = last; id !== undefined;) {
    const now: Known | undefined = known.get(id);
    if (now === undefined) break;
    points.push(pointAt(now.spot));
    id = now.before;
  }
  return withoutStraight(points.toReversed());
}

/** Where the boxes lie on each other there may be no way around: the shortest one then, with one corner. */
function straightOut(from: Port, to: Port): Point[] {
  const [a, b] = [from.exits[0]?.point, to.exits[0]?.point];
  if (a === undefined || b === undefined) return [];
  return withoutStraight([a, { x: b.x, y: a.y }, b]);
}

const isBetween = (a: number, b: number, c: number): boolean => (b - a) * (c - b) >= 0;
/** The points without those where the way goes straight on. Where it turns back it stays: someone put a point there. */
export function withoutStraight(points: readonly Point[]): Point[] {
  const out: Point[] = [];
  for (const point of points) {
    const [a, b] = [out.at(-2), out.at(-1)];
    if (b !== undefined && b.x === point.x && b.y === point.y) continue;
    const isOn =
      a !== undefined &&
      b !== undefined &&
      ((a.x === b.x && b.x === point.x && isBetween(a.y, b.y, point.y)) ||
        (a.y === b.y && b.y === point.y && isBetween(a.x, b.x, point.x)));
    if (isOn) out[out.length - 1] = point;
    else out.push(point);
  }
  return out;
}
