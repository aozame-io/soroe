/** Edits that line shapes up with each other: along an edge or a middle, as far apart, and as large. */
import { boxAround, type Box, type Point } from '../canvas/geometry';
import type { Page } from '../model';
import { moved } from './edits';
import { placedAt } from './sizes';

export type AlignTo = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom';
export type Axis = 'x' | 'y';
/** The boxes of what is chosen, as it is seen on the sheet. */
export type Boxes = ReadonlyMap<string, Box>;

const SIZE = { x: 'width', y: 'height' } as const;

/** Along which axis each goes, and to which part of the box around all. */
const WAYS: Readonly<Record<AlignTo, readonly [Axis, number]>> = {
  left: ['x', 0],
  center: ['x', 0.5],
  right: ['x', 1],
  top: ['y', 0],
  middle: ['y', 0.5],
  bottom: ['y', 1],
};
const along = (axis: Axis, by: number): Point => (axis === 'x' ? { x: by, y: 0 } : { x: 0, y: by });
function wayTo(box: Box, all: Box, to: AlignTo): Point {
  const [axis, part] = WAYS[to];
  const spare = all[SIZE[axis]] - box[SIZE[axis]];
  return along(axis, all[axis] - box[axis] + spare * part);
}

/** Moves each to the same edge or middle of the box around all of them. */
export function aligned(page: Page, boxes: Boxes, to: AlignTo): Page {
  const all = boxAround(
    [...boxes.values()].flatMap((box) => [box, { x: box.x + box.width, y: box.y + box.height }]),
  );
  if (all === undefined || boxes.size < 2) return page;
  let next = page;
  for (const [id, box] of boxes) next = moved(next, [id], wayTo(box, all, to));
  return next;
}

/** Leaves the first and the last where they are, and the same gap between each two. */
export function spreadOut(page: Page, boxes: Boxes, axis: Axis): Page {
  const size = SIZE[axis];
  const row = [...boxes].toSorted(
    ([, a], [, b]) => a[axis] + a[size] / 2 - (b[axis] + b[size] / 2),
  );
  const [first, last] = [row[0]?.[1], row.at(-1)?.[1]];
  if (first === undefined || last === undefined || row.length < 3) return page;
  const filled = row.reduce((sum, [, box]) => sum + box[size], 0);
  const gap = (last[axis] + last[size] - first[axis] - filled) / (row.length - 1);
  let next = page;
  let at = first[axis];
  for (const [id, box] of row) {
    const by = at - box[axis];
    // The sum of many gaps is a hair off
    if (Math.abs(by) > 1e-6) next = moved(next, [id], along(axis, by));
    at += box[size] + gap;
  }
  return next;
}

/** Makes all as wide, or as high, as the largest. The boxes are those before a turn. */
export function sameSize(page: Page, boxes: Boxes, axis: Axis): Page {
  if (boxes.size < 2) return page;
  const size = SIZE[axis];
  const most = Math.max(...[...boxes.values()].map((box) => box[size]));
  const wanted = [...boxes].filter(([, box]) => box[size] !== most);
  return wanted.length === 0
    ? page
    : placedAt(page, new Map(wanted.map(([id, box]) => [id, { ...box, [size]: most }])));
}
