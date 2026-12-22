/** The arithmetic of the rulers: ticks, the gaps between two boxes, and edges to snap to. */
export type Point = { x: number; y: number };
export type Box = { left: number; top: number; right: number; bottom: number };
/** A horizontal or vertical line. `dashed` only leads the eye to an edge: it has no length to read. */
export type Line = { from: Point; to: Point; dashed?: true };

export const lengthOf = ({ from, to }: Line): number =>
  Math.abs(to.x - from.x) + Math.abs(to.y - from.y);

const STEPS = [50, 100, 200, 500, 1000];
/** Closest that two numbers on a ruler may be, in pixels on the screen. */
const MIN_LABEL_GAP = 50;

export type Tick = { at: number; size: 'number' | 'half' | 'small' };

/** The ticks from `from` on, over `length` pixels. `scale` is how large a pixel is on the screen. */
export function ticksOf(from: number, length: number, scale = 1): Tick[] {
  const step = STEPS.find((s) => s * scale >= MIN_LABEL_GAP) ?? 1000;
  const small = step / 10;
  const first = Math.ceil(from / small);
  const count = Math.max(0, Math.floor((from + length) / small) - first + 1);
  return Array.from({ length: count }, (_, i) => {
    const n = first + i;
    return { at: n * small, size: n % 10 === 0 ? 'number' : n % 5 === 0 ? 'half' : 'small' };
  });
}

/** One axis of two boxes. */
type Span = { lo: number; hi: number };
type Gap = { from: number; to: number };

const middle = ({ lo, hi }: Span): number => (lo + hi) / 2;

/** What is between two spans, from `a` to `b`; `undefined` when they overlap. */
function between(a: Span, b: Span): Gap | undefined {
  if (a.hi <= b.lo) return { from: a.hi, to: b.lo };
  return b.hi <= a.lo ? { from: a.lo, to: b.hi } : undefined;
}

/** Where on the other axis to draw a gap: the middle of what the boxes share there, else of `a`. */
function crossing(a: Span, b: Span): number {
  const shared = { lo: Math.max(a.lo, b.lo), hi: Math.min(a.hi, b.hi) };
  return middle(shared.lo <= shared.hi ? shared : a);
}

const contains = (outer: Box, inner: Box): boolean =>
  outer.left <= inner.left &&
  outer.top <= inner.top &&
  outer.right >= inner.right &&
  outer.bottom >= inner.bottom;

function insets(outer: Box, inner: Box): Line[] {
  const x = (inner.left + inner.right) / 2;
  const y = (inner.top + inner.bottom) / 2;
  const lines: Line[] = [
    { from: { x: outer.left, y }, to: { x: inner.left, y } },
    { from: { x: inner.right, y }, to: { x: outer.right, y } },
    { from: { x, y: outer.top }, to: { x, y: inner.top } },
    { from: { x, y: inner.bottom }, to: { x, y: outer.bottom } },
  ];
  return lines.filter((line) => lengthOf(line) > 0);
}

/** The nearest point of a span. */
const nearest = (at: number, { lo, hi }: Span): number => Math.min(hi, Math.max(lo, at));

/**
 * The distances between two boxes: across the gap on each axis that has one, or from each side of
 * the inner box to the outer one. Boxes that only partly overlap have none.
 */
export function gapsBetween(a: Box, b: Box): Line[] {
  const ax = { lo: a.left, hi: a.right };
  const ay = { lo: a.top, hi: a.bottom };
  const bx = { lo: b.left, hi: b.right };
  const by = { lo: b.top, hi: b.bottom };
  const gapX = between(ax, bx);
  const gapY = between(ay, by);
  const lines: Line[] = [];
  if (gapX !== undefined) {
    const y = crossing(ay, by);
    const to = { x: gapX.to, y };
    lines.push({ from: { x: gapX.from, y }, to });
    const edge = nearest(y, by);
    if (edge !== y) lines.push({ from: to, to: { x: to.x, y: edge }, dashed: true });
  }
  if (gapY !== undefined) {
    const x = crossing(ax, bx);
    const to = { x, y: gapY.to };
    lines.push({ from: { x, y: gapY.from }, to });
    const edge = nearest(x, bx);
    if (edge !== x) lines.push({ from: to, to: { x: edge, y: to.y }, dashed: true });
  }
  if (lines.length > 0) return lines;
  if (contains(a, b)) return insets(a, b);
  return contains(b, a) ? insets(b, a) : [];
}

/** `at`, or the closest of `edges` when it is within `reach`. */
export function snapTo(at: number, edges: readonly number[], reach: number): number {
  const best = edges.toSorted((p, q) => Math.abs(p - at) - Math.abs(q - at))[0];
  return best !== undefined && Math.abs(best - at) <= reach ? best : at;
}

/** Keeps the longer side only, for a straight line. */
export const straighten = (from: Point, to: Point): Point =>
  Math.abs(to.x - from.x) >= Math.abs(to.y - from.y)
    ? { x: to.x, y: from.y }
    : { x: from.x, y: to.y };
