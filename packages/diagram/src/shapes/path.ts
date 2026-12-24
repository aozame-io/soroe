/** The outline of a form as moves of a pen: drawn as SVG, and asked where a line meets it. */
import { between, type Point } from '../canvas/geometry';
import { tidy } from '../canvas/marks';

export type Move =
  | { readonly to: Point; readonly by: 'jump' | 'line' }
  | { readonly to: Point; readonly by: 'curve'; readonly one: Point; readonly two: Point }
  | { readonly by: 'close' };
export type Path = readonly Move[];

const at = (x: number, y: number): Point => ({ x, y });
export const jump = (x: number, y: number): Move => ({ by: 'jump', to: at(x, y) });
export const line = (x: number, y: number): Move => ({ by: 'line', to: at(x, y) });
export const curve = (
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x: number,
  y: number,
): Move => ({ by: 'curve', one: at(x1, y1), two: at(x2, y2), to: at(x, y) });
export const CLOSE: Move = { by: 'close' };

/** Straight pieces from corner to corner. */
export const open = (...points: readonly (readonly [number, number])[]): Path =>
  points.map(([x, y], i) => (i === 0 ? jump(x, y) : line(x, y)));
export const closed = (...points: readonly (readonly [number, number])[]): Path => [
  ...open(...points),
  CLOSE,
];

/** How far the two points between lie from the ends for a curve to be a quarter of a circle. */
const ROUND = 0.5523;

export function ellipse(x: number, y: number, width: number, height: number): Path {
  const [rx, ry] = [width / 2, height / 2];
  const [cx, cy, kx, ky] = [x + rx, y + ry, rx * ROUND, ry * ROUND];
  return [
    jump(cx, y),
    curve(cx + kx, y, x + width, cy - ky, x + width, cy),
    curve(x + width, cy + ky, cx + kx, y + height, cx, y + height),
    curve(cx - kx, y + height, x, cy + ky, x, cy),
    curve(x, cy - ky, cx - kx, y, cx, y),
    CLOSE,
  ];
}

/** A closed form with its corners rounded, by less where a side is short. */
export function roundedCorners(corners: readonly Point[], radius: number, isClosed = true): Path {
  const moves: Move[] = [];
  const last = corners.length - 1;
  corners.forEach((corner, i) => {
    const before = corners[i === 0 ? last : i - 1] ?? corner;
    const after = corners[i === last ? 0 : i + 1] ?? corner;
    if (!isClosed && (i === 0 || i === last)) {
      moves.push({ by: i === 0 ? 'jump' : 'line', to: corner });
      return;
    }
    const [a, b] = [cutFrom(corner, before, radius), cutFrom(corner, after, radius)];
    moves.push(
      { by: moves.length === 0 ? 'jump' : 'line', to: a },
      { by: 'curve', one: between(a, corner, ROUND), two: between(b, corner, ROUND), to: b },
    );
  });
  return isClosed ? [...moves, CLOSE] : moves;
}
function cutFrom(corner: Point, other: Point, radius: number): Point {
  const long = Math.hypot(other.x - corner.x, other.y - corner.y);
  return long === 0 ? corner : between(corner, other, Math.min(radius, long / 2) / long);
}

/** Every point of the path put somewhere else: turned, mirrored, moved. */
export const mapped = (path: Path, put: (point: Point) => Point): Path =>
  path.map((move): Move => {
    if (move.by === 'close') return move;
    return move.by === 'curve'
      ? { by: 'curve', one: put(move.one), two: put(move.two), to: put(move.to) }
      : { by: move.by, to: put(move.to) };
  });

const pair = ({ x, y }: Point): string => `${String(tidy(x))} ${String(tidy(y))}`;
/** The path as the `d` of an SVG `<path>`. */
export const pathText = (path: Path): string =>
  path
    .map((move) => {
      if (move.by === 'close') return 'Z';
      if (move.by === 'curve') return `C${pair(move.one)} ${pair(move.two)} ${pair(move.to)}`;
      return `${move.by === 'jump' ? 'M' : 'L'}${pair(move.to)}`;
    })
    .join('');

const PIECES = 16;
const onCurve = (from: Point, one: Point, two: Point, to: Point, t: number): Point => {
  const [a, b, c] = [between(from, one, t), between(one, two, t), between(two, to, t)];
  return between(between(a, b, t), between(b, c, t), t);
};

/** The path as straight pieces, close enough to say where something meets it. */
export function flattened(path: Path): Point[] {
  const points: Point[] = [];
  let first: Point | undefined;
  for (const move of path) {
    const from = points.at(-1);
    if (move.by === 'close') {
      if (first !== undefined) points.push(first);
      continue;
    }
    if (move.by === 'jump') first = move.to;
    if (move.by === 'curve' && from !== undefined)
      for (let i = 1; i < PIECES; i += 1)
        points.push(onCurve(from, move.one, move.two, move.to, i / PIECES));
    points.push(move.to);
  }
  return points;
}
