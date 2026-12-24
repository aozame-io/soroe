/** Places on a grid. A size of 0 is no grid. */
import type { Point } from './geometry';

export const onGrid = (value: number, size: number): number =>
  size > 0 ? Math.round(value / size) * size : value;

export const pointOnGrid = ({ x, y }: Point, size: number): Point => ({
  x: onGrid(x, size),
  y: onGrid(y, size),
});

/** How far to move something at `from` when it was dragged by `by`, so that it lands on the grid. */
export const moveOnGrid = (from: Point, by: Point, size: number): Point => ({
  x: by.x === 0 ? 0 : onGrid(from.x + by.x, size) - from.x,
  y: by.y === 0 ? 0 : onGrid(from.y + by.y, size) - from.y,
});
