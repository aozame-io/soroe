/** The points of a scatter chart: where they are, which is nearest, and which comes next. */
import { nameOf, valueOf, type ChartRow } from './data';
import { logScaleOf, placeOf, scaleOf, type Scale } from './scale';

export type Row = {
  /** What tells the row apart: what is under `id`, or its place in the data. */
  id: string;
  name: string;
  /** Which of the series it belongs to, by its place. */
  series: number;
  isHighlighted: boolean;
  x: number | null;
  y: number | null;
  row: ChartRow;
};

/** A row that has a place in the plot, in percent from the left and from the bottom. */
export type Plotted = Row & { x: number; y: number; left: number; bottom: number };

/** The names of the groups that there are, in the order they come. */
export const groupsOf = (data: readonly ChartRow[], group: string): string[] => [
  ...new Set(data.map((row) => nameOf(row, group))),
];

type Keys = {
  id: string;
  name: string;
  x: string;
  y: string;
  /** Left out, all rows are of the first series. */
  group: string | undefined;
  series: readonly { key: string }[];
  isHighlighted: (row: ChartRow) => boolean;
};

/** The rows of the series, in the order of the data. A row of no series is left out. */
export function rowsOf(data: readonly ChartRow[], keys: Keys): Row[] {
  const places = new Map(keys.series.map(({ key }, at) => [key, at]));
  return data.flatMap((row, index) => {
    const series = keys.group === undefined ? 0 : places.get(nameOf(row, keys.group));
    if (series === undefined) return [];
    return [
      {
        id: nameOf(row, keys.id) || String(index),
        name: nameOf(row, keys.name),
        series,
        isHighlighted: keys.isHighlighted(row),
        x: valueOf(row, keys.x),
        y: valueOf(row, keys.y),
        row,
      },
    ];
  });
}

type Ends = { log?: boolean | undefined; min?: number | undefined; max?: number | undefined };

/** The axis for these numbers. Zero is on it only when a number or `min` says so. */
export function pointAxisOf(
  values: readonly (number | null)[],
  { log = false, min, max }: Ends,
): Scale {
  let [low, high] = [Infinity, -Infinity];
  for (const value of values) {
    if (value === null || !Number.isFinite(value) || (log && value <= 0)) continue;
    low = Math.min(low, value);
    high = Math.max(high, value);
  }
  if (log) return logScaleOf(min !== undefined && min > 0 ? min : low, max ?? high);
  const from = min ?? low;
  return scaleOf(from, Math.max(from, max ?? high));
}

const isOn = (scale: Scale, value: number): boolean => value >= scale.min && value <= scale.max;

/** The rows that have both numbers, and both on the axes. */
export const plottedOf = (rows: readonly Row[], across: Scale, up: Scale): Plotted[] =>
  rows.flatMap(({ x, y, ...row }) =>
    x === null || y === null || !isOn(across, x) || !isOn(up, y)
      ? []
      : [{ ...row, x, y, left: placeOf(across, x), bottom: placeOf(up, y) }],
  );

/** The size of the plot, and a place in it from its top left corner, in pixels. */
export type Spot = { width: number; height: number; x: number; y: number };

/** The point nearest to a place, if one is within `reach` pixels. */
export function nearestOf(
  points: readonly Plotted[],
  { width, height, x, y }: Spot,
  reach: number,
): Plotted | undefined {
  let found: Plotted | undefined;
  let least = reach;
  for (const point of points) {
    const away = Math.hypot((point.left / 100) * width - x, (1 - point.bottom / 100) * height - y);
    // The last one of those in the same place is the one on top
    if (away <= least) [found, least] = [point, away];
  }
  return found;
}

/** The points from the left to the right, or from the bottom to the top. */
export const inOrder = (points: readonly Plotted[], by: 'x' | 'y'): Plotted[] => {
  const then = by === 'x' ? 'y' : 'x';
  return points.toSorted((a, b) => a[by] - b[by] || a[then] - b[then]);
};

/** Where each key goes to: along which axis, and in which direction. */
const KEYS: Readonly<Record<string, { by: 'x' | 'y'; step: 1 | -1 } | 'first' | 'last'>> = {
  ArrowRight: { by: 'x', step: 1 },
  ArrowLeft: { by: 'x', step: -1 },
  ArrowUp: { by: 'y', step: 1 },
  ArrowDown: { by: 'y', step: -1 },
  Home: 'first',
  End: 'last',
};

/**
 * The point that a key leads to from the point `id`. Every point is reached with the left and right
 * arrows alone, and with up and down alone. At the end it stays; without a point yet, it begins at
 * the end the key comes from.
 */
export function nextOf(
  points: readonly Plotted[],
  id: string | undefined,
  key: string,
): Plotted | undefined {
  const way = KEYS[key];
  if (way === undefined) return undefined;
  const line = inOrder(points, typeof way === 'string' ? 'x' : way.by);
  if (way === 'first') return line[0];
  if (way === 'last') return line.at(-1);
  const at = line.findIndex((point) => point.id === id);
  if (at === -1) return way.step === 1 ? line[0] : line.at(-1);
  return line[Math.min(line.length - 1, Math.max(0, at + way.step))];
}
