/** The shapes of a drawing: their outline, and which of them the eraser touches. No DOM. */
export type Point = { x: number; y: number };
export type Offset = Point;

type Style = { color: string; width: number };
type LineKind = 'pen' | 'line' | 'arrow' | 'rectangle' | 'ellipse';
/** All but the pen have two points: where the drag started and ended. */
export type Stroke = Style & { kind: LineKind; points: readonly Point[] };
/** Its points are the corners of its box. */
export type Text = Style & { kind: 'text'; points: readonly [Point, Point]; text: string };
export type Shape = Stroke | Text;

export const isStrokeKind = (tool: string): tool is LineKind =>
  ['pen', 'line', 'arrow', 'rectangle', 'ellipse'].includes(tool);

export const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

/** The text size that goes with a line width. */
export const textSize = (width: number): number => 12 + width * 3;

const ends = (points: readonly Point[]): [Point, Point] => {
  const first = points[0] ?? { x: 0, y: 0 };
  return [first, points.at(-1) ?? first];
};

/** With Shift: a line in steps of 45°, a square, a circle. */
export function constrained(kind: LineKind, from: Point, to: Point): Point {
  const x = to.x - from.x;
  const y = to.y - from.y;
  if (kind === 'line' || kind === 'arrow') {
    const step = Math.PI / 4;
    const angle = Math.round(Math.atan2(y, x) / step) * step;
    // As far along the new direction as the pointer is
    const length = x * Math.cos(angle) + y * Math.sin(angle);
    return { x: from.x + length * Math.cos(angle), y: from.y + length * Math.sin(angle) };
  }
  const side = Math.max(Math.abs(x), Math.abs(y));
  return { x: from.x + (x < 0 ? -side : side), y: from.y + (y < 0 ? -side : side) };
}

const at = ({ x, y }: Point): string => `${x.toFixed(1)} ${y.toFixed(1)}`;

/** Curves through the middles between the points, so that a fast stroke has no corners. */
function penPath(points: readonly Point[]): string {
  const [first, last] = ends(points);
  if (points.length < 3) return `M${at(first)}L${at(last)}`;
  const curves = points.slice(1, -1).map((p, i) => {
    const next = points[i + 2] ?? p;
    return `Q${at(p)} ${at({ x: (p.x + next.x) / 2, y: (p.y + next.y) / 2 })}`;
  });
  return `M${at(first)}${curves.join('')}L${at(last)}`;
}

function arrowHead(from: Point, to: Point, width: number): string {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const size = Math.min(width * 3 + 6, distance(from, to));
  const side = (turn: number): Point => ({
    x: to.x - size * Math.cos(angle + turn),
    y: to.y - size * Math.sin(angle + turn),
  });
  return `M${at(side(0.5))}L${at(to)}L${at(side(-0.5))}`;
}

/** The `d` of the `<path>` that draws it. */
export function pathOf({ kind, points, width }: Stroke): string {
  const [a, b] = ends(points);
  if (kind === 'pen') return penPath(points);
  if (kind === 'line') return `M${at(a)}L${at(b)}`;
  if (kind === 'arrow') return `M${at(a)}L${at(b)}${arrowHead(a, b, width)}`;
  if (kind === 'rectangle')
    return `M${at(a)}L${at({ x: b.x, y: a.y })}L${at(b)}L${at({ x: a.x, y: b.y })}Z`;
  const rx = Math.abs(b.x - a.x) / 2;
  const ry = Math.abs(b.y - a.y) / 2;
  const y = (a.y + b.y) / 2;
  const left = { x: Math.min(a.x, b.x), y };
  const right = { x: Math.max(a.x, b.x), y };
  const arc = (to: Point): string => `A${rx.toFixed(1)} ${ry.toFixed(1)} 0 0 1 ${at(to)}`;
  return `M${at(left)}${arc(right)}${arc(left)}Z`;
}

/** The point that says what the shape is about: the tip of an arrow, the middle of the others. */
export function aim({ kind, points }: Shape): Point {
  const [a, b] = ends(points);
  if (kind === 'arrow') return b;
  if (kind === 'text') return a;
  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);
  return {
    x: (Math.min(...xs) + Math.max(...xs)) / 2,
    y: (Math.min(...ys) + Math.max(...ys)) / 2,
  };
}

function toSegment(p: Point, a: Point, b: Point): number {
  const length = distance(a, b);
  if (length === 0) return distance(p, a);
  const along = ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / length ** 2;
  const t = Math.max(0, Math.min(1, along));
  return distance(p, { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) });
}

const ELLIPSE_SIDES = 48;

/** The shape as straight lines. */
function outline({ kind, points }: Stroke): readonly Point[] {
  const [a, b] = ends(points);
  if (kind === 'rectangle') return [a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }, a];
  if (kind !== 'ellipse') return points;
  return Array.from({ length: ELLIPSE_SIDES + 1 }, (_, i) => {
    const angle = (i / ELLIPSE_SIDES) * 2 * Math.PI;
    return {
      x: (a.x + b.x) / 2 + (Math.cos(angle) * (b.x - a.x)) / 2,
      y: (a.y + b.y) / 2 + (Math.sin(angle) * (b.y - a.y)) / 2,
    };
  });
}

/** Whether an eraser of this radius touches the shape. The inside of a rectangle is not part of it. */
export function touches(shape: Shape, p: Point, radius: number): boolean {
  if (shape.kind === 'text') {
    const [a, b] = shape.points;
    const nearest = {
      x: Math.max(a.x, Math.min(b.x, p.x)),
      y: Math.max(a.y, Math.min(b.y, p.y)),
    };
    return distance(p, nearest) <= radius;
  }
  const line = outline(shape);
  const reach = radius + shape.width / 2;
  return line.some((from, i) => toSegment(p, from, line[i + 1] ?? from) <= reach);
}
