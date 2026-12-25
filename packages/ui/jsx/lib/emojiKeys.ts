/** Where the arrow keys go in the emoji of the picker, which are rows of buttons that wrap. */

export type Spot = { left: number; top: number };

/** Two buttons are in a row when their tops are this close. */
const NEAR = 2;
const inRow = (a: Spot, b: Spot): boolean => Math.abs(a.top - b.top) <= NEAR;

/** The first and the last button of the row of a button. */
function rowOf(
  count: number,
  spot: (i: number) => Spot,
  at: number,
): [first: number, last: number] {
  const own = spot(at);
  let first = at;
  let last = at;
  // oxlint-disable-next-line no-restricted-syntax -- steps to the start of the row
  while (first > 0 && inRow(spot(first - 1), own)) first -= 1;
  // oxlint-disable-next-line no-restricted-syntax -- steps to the end of the row
  while (last < count - 1 && inRow(spot(last + 1), own)) last += 1;
  return [first, last];
}

/** The button of a row that is nearest to a place from left to right. */
function nearest(spot: (i: number) => Spot, [first, last]: [number, number], left: number): number {
  const row = Array.from({ length: last - first + 1 }, (_, i) => first + i);
  const away = row.map((i) => Math.abs(spot(i).left - left));
  return first + away.indexOf(Math.min(...away));
}

/**
 * The button a key leads to from button `at` of `count`, or undefined where it leads nowhere (up from
 * the first row). `spot` reads where a button is; only the rows around `at` are read.
 */
export function emojiMove(
  key: string,
  at: number,
  count: number,
  spot: (i: number) => Spot,
  isRtl = false,
): number | undefined {
  const forward = isRtl ? 'ArrowLeft' : 'ArrowRight';
  const back = isRtl ? 'ArrowRight' : 'ArrowLeft';
  if (key === forward) return at < count - 1 ? at + 1 : undefined;
  if (key === back) return at > 0 ? at - 1 : undefined;
  const row = rowOf(count, spot, at);
  if (key === 'Home') return row[0];
  if (key === 'End') return row[1];
  if (key === 'ArrowDown') {
    if (row[1] >= count - 1) return undefined;
    return nearest(spot, rowOf(count, spot, row[1] + 1), spot(at).left);
  }
  if (key === 'ArrowUp') {
    if (row[0] <= 0) return undefined;
    return nearest(spot, rowOf(count, spot, row[0] - 1), spot(at).left);
  }
  return undefined;
}
