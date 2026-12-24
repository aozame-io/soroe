/** Where the rows and the columns of a `SheetView` are, and which of them are in sight. */

export type SheetMerge = {
  /** The cell at its beginning, which has the text. From 0. */
  row: number;
  column: number;
  /** How many rows and columns it goes over. */
  rows: number;
  columns: number;
};

/** The rows or the columns, one after the other. A size of 0 hides one. */
export type Tracks = {
  count: number;
  /** How long all of them are, in pixels. */
  total: number;
  /** Where one begins. The one after the last begins at the end. */
  start: (index: number) => number;
  size: (index: number) => number;
  /** The one at a place. Before the first it is the first, behind the last the last. */
  find: (place: number) => number;
};

/** A row may be written at any height, but an endless one would hide the rest. */
const sizeOf = (size: number): number => (Number.isFinite(size) ? Math.max(0, size) : 0);

export function tracksOf(count: number, size: number | ((index: number) => number)): Tracks {
  const last = Math.max(0, count - 1);
  if (typeof size === 'number') {
    const each = Math.max(1, sizeOf(size));
    return {
      count,
      total: count * each,
      start: (index) => index * each,
      size: () => each,
      find: (place) => Math.min(last, Math.max(0, Math.floor(place / each))),
    };
  }
  const starts = new Float64Array(count + 1);
  for (let i = 0; i < count; i += 1) starts[i + 1] = (starts[i] ?? 0) + sizeOf(size(i));
  const start = (index: number): number => starts[index] ?? 0;
  return {
    count,
    total: start(count),
    start,
    size: (index) => start(index + 1) - start(index),
    find: (place) => {
      let [low, high] = [0, last];
      while (low < high) {
        const middle = Math.ceil((low + high) / 2);
        if (start(middle) <= place) low = middle;
        else high = middle - 1;
      }
      return low;
    },
  };
}

/** The first one to draw and the one after the last. */
export type Span = readonly [number, number];

/** What is in sight from one place to another, and some more on both sides. */
export function spanOf(tracks: Tracks, from: number, to: number, spare: number): Span {
  // What got shorter may still be scrolled past its new end
  const start = Math.max(0, Math.min(from, tracks.total - (to - from)));
  return [
    Math.max(0, tracks.find(start) - spare),
    Math.min(tracks.count, tracks.find(start + to - from) + 1 + spare),
  ];
}

const crosses = (from: number, count: number, [start, end]: Span): boolean =>
  from < end && from + count > start;

export const mergeAt = (
  merges: readonly SheetMerge[],
  row: number,
  column: number,
): SheetMerge | undefined =>
  merges.find(
    (one) =>
      crosses(one.row, one.rows, [row, row + 1]) &&
      crosses(one.column, one.columns, [column, column + 1]),
  );

/** The numbers of a span, and those in front of it where a merge begins that reaches into it. */
function withStarts([from, to]: Span, starts: readonly number[]): number[] {
  const before = new Set(starts.filter((start) => start < from));
  return [
    ...[...before].toSorted((a, b) => a - b),
    ...Array.from({ length: Math.max(0, to - from) }, (_, i) => from + i),
  ];
}

/**
 * What is drawn besides the rows and columns that are held in sight: those of the spans, and those in
 * front of them where a merge begins that reaches into what is seen. `near` are all such merges.
 */
export function drawnOf(
  merges: readonly SheetMerge[],
  rows: Span,
  columns: Span,
  held: { rows: number; columns: number },
): { near: SheetMerge[]; drawnRows: number[]; drawn: number[] } {
  const isSeen = (from: number, count: number, span: Span, first: number): boolean =>
    from < first || crosses(from, count, span);
  const near = merges.filter(
    (one) =>
      isSeen(one.row, one.rows, rows, held.rows) &&
      isSeen(one.column, one.columns, columns, held.columns),
  );
  const rowStarts = near.map(({ row }) => row);
  const columnStarts = near.map(({ column }) => column);
  return {
    near,
    drawnRows: withStarts(rows, rowStarts).filter((row) => row >= held.rows),
    drawn: withStarts(columns, columnStarts).filter((column) => column >= held.columns),
  };
}

/**
 * How many rows or columns stay in sight. None when they would take more than half of the room: on a
 * phone nothing else could be reached then.
 */
export const heldOf = (tracks: Tracks, held: number | undefined, room: number): number => {
  const count = Math.min(tracks.count, Math.max(0, held ?? 0));
  return tracks.start(count) > room / 2 ? 0 : count;
};
