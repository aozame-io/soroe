/** Where the keys lead to in a `SheetView`, what is chosen in it, and what copying that gives. */
import { mergeAt, type SheetMerge, type Tracks } from './sheetTracks';

/** A cell, from 0. The row -1 is the head of the columns. */
export type SheetPlace = { row: number; column: number };
/** All cells between two, whichever comes first. The ends count. */
export type SheetArea = { top: number; bottom: number; left: number; right: number };

export type Sheet = {
  rows: Tracks;
  columns: Tracks;
  merges: readonly SheetMerge[];
};

type Keys = { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean };

/** The next one that is not hidden. Where there is none, it stays. */
function next(tracks: Tracks, from: number, by: 1 | -1, before: number, first: number): number {
  // oxlint-disable-next-line no-restricted-syntax -- steps over the hidden ones, up to a whole sheet of them
  for (let at = from; at >= first && at < tracks.count; at += by)
    if (at === -1 || tracks.size(at) > 0) return at;
  return before;
}

/**
 * Arrows go to the cell beside, over a merged one in one step. Home and End go to the ends of the row,
 * with Ctrl to the first and the last cell of all, Page Up and Page Down by what is in sight.
 * Undefined for a key that is not the sheet's.
 */
export function placeForKey(
  e: Keys,
  at: SheetPlace,
  { rows, columns, merges }: Sheet,
  view: { page: number; rtl: boolean },
): SheetPlace | undefined {
  if (e.altKey || columns.count === 0) return undefined;
  const isAll = e.ctrlKey || e.metaKey;
  const here = mergeAt(merges, at.row, at.column) ?? { ...at, rows: 1, columns: 1 };
  const down = (to: number, by: 1 | -1): number => next(rows, to, by, at.row, -1);
  const aside = (to: number, by: 1 | -1): number => next(columns, to, by, at.column, 0);
  const forward = (): SheetPlace => ({
    row: at.row,
    column: aside(here.column + here.columns, 1),
  });
  const back = (): SheetPlace => ({ row: at.row, column: aside(here.column - 1, -1) });
  const page = (by: 1 | -1): SheetPlace => {
    const to = rows.find(rows.start(Math.max(0, at.row)) + by * view.page);
    return { row: next(rows, to, by, at.row, 0), column: at.column };
  };
  const ends = {
    first: aside(0, 1),
    last: aside(columns.count - 1, -1),
    top: down(0, 1),
    bottom: down(rows.count - 1, -1),
  };
  const by: Partial<Record<string, () => SheetPlace>> = {
    ArrowUp: () => ({ row: isAll ? ends.top : down(here.row - 1, -1), column: at.column }),
    ArrowDown: () => ({
      row: isAll ? ends.bottom : down(here.row + here.rows, 1),
      column: at.column,
    }),
    ArrowLeft: view.rtl ? forward : back,
    ArrowRight: view.rtl ? back : forward,
    Home: () => ({ row: isAll ? ends.top : at.row, column: ends.first }),
    End: () => ({ row: isAll ? ends.bottom : at.row, column: ends.last }),
    PageUp: () => page(-1),
    PageDown: () => page(1),
  };
  const to = by[e.key]?.();
  if (to === undefined) return undefined;
  const merge = to.row < 0 ? undefined : mergeAt(merges, to.row, to.column);
  return merge === undefined ? to : { row: merge.row, column: merge.column };
}

export const areaOf = (a: SheetPlace, b: SheetPlace): SheetArea => ({
  top: Math.min(a.row, b.row),
  bottom: Math.max(a.row, b.row),
  left: Math.min(a.column, b.column),
  right: Math.max(a.column, b.column),
});

export const isIn = (area: SheetArea, row: number, column: number): boolean =>
  row >= area.top && row <= area.bottom && column >= area.left && column <= area.right;

/** As spreadsheets put cells on the clipboard: tabs between them, in quotes where a cell has such signs. */
const pasted = (cell: string): string =>
  /[\t\n\r"]/u.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell;

/** So many cells are copied at the most. More would stop the page: a sheet can have 17 billion. */
const MOST_COPIED = 5_000_000;
export const isTooLargeToCopy = ({ top, bottom, left, right }: SheetArea): boolean =>
  (bottom - top + 1) * (right - left + 1) > MOST_COPIED;

/** What copying gives: the text of one cell as it is, of several as a table for a spreadsheet. */
export function copiedCells(
  { top, bottom, left, right }: SheetArea,
  text: (row: number, column: number) => string,
): string {
  if (top === bottom && left === right) return text(top, left);
  const line = (row: number): string =>
    Array.from({ length: right - left + 1 }, (_, i) => pasted(text(row, left + i))).join('\t');
  return Array.from({ length: bottom - top + 1 }, (_, i) => line(top + i)).join('\n');
}

/** Where to scroll to, so that something from `start` to `end` is in the part from `from` to `to`. */
export function scrolledTo(
  now: number,
  room: number,
  { start, end }: { start: number; end: number },
): number {
  // What is larger than the room shows its beginning
  if (start < now || end - start > room) return start;
  return end > now + room ? end - room : now;
}
