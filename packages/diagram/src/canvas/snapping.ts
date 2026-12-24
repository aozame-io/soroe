/** Where something that is dragged lines up with what stands around it. */
import type { Box, Point } from './geometry';

/** A line on the sheet, from one end of what lines up to the other. */
export type GuideLine = { readonly from: Point; readonly to: Point };
export type Snapped = {
  /** How far to move it so that it lines up; nothing along an axis where nothing is near. */
  readonly x: number | undefined;
  readonly y: number | undefined;
  readonly lines: readonly GuideLine[];
};
type Axis = 'x' | 'y';

const SIZE = { x: 'width', y: 'height' } as const;
/** The places of a box that can line up: its two edges and its middle. */
const spots = (box: Box, axis: Axis): [number, number, number] => {
  const [from, size] = [box[axis], box[SIZE[axis]]];
  return [from, from + size / 2, from + size];
};
const same = (a: number, b: number): boolean => Math.abs(a - b) < 1e-6;

/** The shortest way to line up along one axis. Of two that are as short, an edge to an edge or a middle to a middle. */
function nearest(box: Box, others: readonly Box[], axis: Axis, reach: number): number | undefined {
  let best: { by: number; cost: number } | undefined;
  const own = spots(box, axis);
  for (const other of others)
    for (const [i, to] of spots(other, axis).entries())
      for (const [j, from] of own.entries()) {
        const by = to - from;
        // A middle on an edge is seldom what is meant
        const cost = Math.abs(by) + (i % 2 === j % 2 ? 0 : reach / 2);
        if (cost <= reach && (best === undefined || cost < best.cost)) best = { by, cost };
      }
  return best?.by;
}

/** One line for each place that lines up, over all the boxes that are on it. */
function linesOf(box: Box, others: readonly Box[], axis: Axis): GuideLine[] {
  const other = axis === 'x' ? 'y' : 'x';
  return spots(box, axis).flatMap((spot) => {
    const on = others.filter((one) => spots(one, axis).some((at) => same(at, spot)));
    if (on.length === 0) return [];
    const all = [box, ...on];
    const from = Math.min(...all.map((one) => one[other]));
    const to = Math.max(...all.map((one) => one[other] + one[SIZE[other]]));
    return axis === 'x'
      ? [{ from: { x: spot, y: from }, to: { x: spot, y: to } }]
      : [{ from: { x: from, y: spot }, to: { x: to, y: spot } }];
  });
}

/** Lines a box up with others that are no further than `reach` off, along the given axes. */
export function snapped(
  box: Box,
  others: readonly Box[],
  { reach, axes }: { reach: number; axes: readonly Axis[] },
): Snapped {
  const [x, y] = (['x', 'y'] as const).map((axis) =>
    axes.includes(axis) ? nearest(box, others, axis, reach) : undefined,
  );
  const there = { ...box, x: box.x + (x ?? 0), y: box.y + (y ?? 0) };
  return {
    x,
    y,
    lines: [
      ...(x === undefined ? [] : linesOf(there, others, 'x')),
      ...(y === undefined ? [] : linesOf(there, others, 'y')),
    ],
  };
}
