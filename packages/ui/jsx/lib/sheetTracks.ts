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
  // oxlint-disable-next-line no-restricted-syntax -- runs for every row of the sheet, up to a million
  for (let i = 0; i < count; i += 1) starts[i + 1] = (starts[i] ?? 0) + sizeOf(size(i));
  const start = (index: number): number => starts[index] ?? 0;
  return {
    count,
    total: start(count),
    start,
    size: (index) => start(index + 1) - start(index),
    find: (place) => {
      let [low, high] = [0, last];
      // oxlint-disable-next-line no-restricted-syntax -- halves the range each time: runs on every scroll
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

/**
 * The numbers of a span without those that are hidden, and `starts`. It leaps over what is hidden: a
 * filter in a spreadsheet hides hundreds of thousands of rows in a row.
 */
function shownIn(tracks: Tracks, [from, to]: Span, starts: readonly number[]): number[] {
  const shown = new Set(starts);
  // oxlint-disable-next-line no-restricted-syntax -- jumps over the hidden rows
  for (let at = from; at < to;) {
    if (tracks.size(at) > 0) shown.add(at);
    at = Math.max(at + 1, tracks.find(tracks.start(at + 1)));
  }
  return [...shown].toSorted((a, b) => a - b);
}

type Both<T> = { rows: T; columns: T };
/** The numbers of the rows and columns to draw: those that are held in sight, and the others. */
type Drawn = {
  /** The merges that reach into what is seen. */
  near: SheetMerge[];
  held: Both<number[]>;
  rest: Both<number[]>;
};

/**
 * What is drawn: the rows and columns that are held in sight, those of the spans, and those in front of
 * them where a merge begins that reaches into what is seen.
 */
export function drawnOf(
  merges: readonly SheetMerge[],
  tracks: Both<Tracks>,
  spans: Both<Span>,
  held: Both<number>,
): Drawn {
  const isSeen = (from: number, count: number, side: keyof Both<unknown>): boolean => {
    const { start, count: all } = tracks[side];
    const isHidden = start(Math.min(all, from + count)) <= start(from);
    return !isHidden && (from < held[side] || crosses(from, count, spans[side]));
  };
  const near = merges.filter(
    (one) => isSeen(one.row, one.rows, 'rows') && isSeen(one.column, one.columns, 'columns'),
  );
  const starts = { rows: near.map(({ row }) => row), columns: near.map(({ column }) => column) };
  const heldOn = (side: keyof Both<unknown>): number[] =>
    shownIn(
      tracks[side],
      [0, held[side]],
      starts[side].filter((at) => at < held[side]),
    );
  const restOn = (side: keyof Both<unknown>): number[] => {
    const [from, to] = spans[side];
    const others = starts[side].filter((at) => at >= held[side]);
    return shownIn(tracks[side], [Math.max(from, held[side]), to], others);
  };
  return {
    near,
    held: { rows: heldOn('rows'), columns: heldOn('columns') },
    rest: { rows: restOn('rows'), columns: restOn('columns') },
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
