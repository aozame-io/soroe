/** Where a line meets the edge of a shape. */
import { add, distance, middle, minus, turned, type Point } from '../canvas/geometry';
import { BARE, formOf } from '../shapes/forms';
import { paramsOf } from '../shapes/lanes';
import { flattened } from '../shapes/path';
import { cornersOn, drawnSize, pointOn, settled, type Placed } from '../shapes/place';

const outlines = new WeakMap<Placed, readonly Point[]>();

/** The edge of the shape on the sheet, as straight pieces. */
function outlineOf(placed: Placed): readonly Point[] {
  const known = outlines.get(placed);
  if (known !== undefined) return known;
  const { shape, box, rotation } = placed;
  const center = middle(box);
  const form = formOf(shape.shape);
  const edge = form.edge ?? (BARE.has(shape.shape) ? undefined : form.outline);
  const points =
    edge === undefined
      ? [...cornersOn(placed), ...cornersOn(placed).slice(0, 1)]
      : flattened(settled(shape, box, edge(...drawnSize(shape, box), paramsOf(shape)))).map(
          (point) => turned(add(point, box), center, rotation),
        );
  outlines.set(placed, points);
  return points;
}

/** Where the way from `a` to `b` crosses the way from `c` to `d`. */
function crossing(a: Point, b: Point, c: Point, d: Point): Point | undefined {
  const [r, s, between] = [minus(b, a), minus(d, c), minus(c, a)];
  const across = r.x * s.y - r.y * s.x;
  if (Math.abs(across) < 1e-9) return undefined;
  const t = (between.x * s.y - between.y * s.x) / across;
  const u = (between.x * r.y - between.y * r.x) / across;
  return t >= -1e-6 && t <= 1 + 1e-6 && u >= -1e-6 && u <= 1 + 1e-6
    ? { x: a.x + r.x * t, y: a.y + r.y * t }
    : undefined;
}

/** Where someone who comes from `from` and goes to `inner` first meets the shape. */
export function meets(placed: Placed, from: Point, inner: Point): Point {
  const outline = outlineOf(placed);
  let best: Point | undefined;
  for (let i = 1; i < outline.length; i += 1) {
    const [c, d] = [outline[i - 1], outline[i]];
    const found = c === undefined || d === undefined ? undefined : crossing(from, inner, c, d);
    if (found !== undefined && (best === undefined || distance(from, found) < distance(from, best)))
      best = found;
  }
  return best ?? inner;
}

const WAYS = { n: at(0, -1), e: at(1, 0), s: at(0, 1), w: at(-1, 0) } as const;
export type Way = keyof typeof WAYS;
export const wayOf = (way: Way): Point => WAYS[way];
function at(x: number, y: number): Point {
  return { x, y };
}

/** Where a line that goes straight out of `inner` to one side leaves the shape. */
export function leaves(placed: Placed, inner: Point, way: Way): Point {
  const far = placed.box.width + placed.box.height + 1;
  const to = WAYS[way];
  return meets(placed, { x: inner.x + to.x * far, y: inner.y + to.y * far }, inner);
}

/** Which side a fixed place on the shape looks to: the nearest one, as the shape is turned. */
export function sideOf(placed: Placed, part: Point): Way {
  const sides: [Way, number][] = [
    ['w', part.x],
    ['e', 1 - part.x],
    ['n', part.y],
    ['s', 1 - part.y],
  ];
  const [side] = sides.reduce((best, one) => (one[1] < best[1] ? one : best));
  const order: readonly Way[] = ['n', 'e', 's', 'w'];
  const quarters = Math.round(placed.rotation / 90);
  return order[(((order.indexOf(side) + quarters) % 4) + 4) % 4] ?? side;
}
/** A fixed place, brought out to the edge where it lies inside the box but beside the form. */
export function fixedOn(placed: Placed, part: Point): Point {
  const point = pointOn(placed, part);
  const isOnBox = part.x === 0 || part.x === 1 || part.y === 0 || part.y === 1;
  return isOnBox ? meets(placed, point, middle(placed.box)) : point;
}
