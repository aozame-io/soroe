/** Puts in order what a damaged file, or one made to do harm, says about its columns and merged cells. */
import { MOST_COLUMNS, type Merge } from './sheetPlaces';

export type Span = { from: number; to: number; width: number };

/** The widths of the columns. Of several for one column the last counts, and each column is set only once. */
export function widthsOf(spans: readonly Span[]): Map<number, number> {
  const widths = new Map<number, number>();
  /** The next column from here that has no width yet. */
  const next = Int32Array.from({ length: MOST_COLUMNS + 1 }, (_, column) => column);
  const free = (column: number): number => {
    let at = column;
    // oxlint-disable-next-line no-restricted-syntax -- follows the links to the next free column, and shortens them on the way
    while (next[at] !== at) {
      const further = next[next[at] ?? at] ?? at;
      next[at] = further;
      at = further;
    }
    return at;
  };
  spans.toReversed().forEach(({ from, to, width }) => {
    const end = Math.min(Math.floor(to), MOST_COLUMNS - 1);
    // oxlint-disable-next-line no-restricted-syntax -- jumps over the columns that have their width
    for (let at = free(Math.max(0, Math.ceil(from))); at <= end; at = free(at)) {
      widths.set(at, width);
      next[at] = at + 1;
    }
  });
  return widths;
}

/**
 * The merged cells that do not lie over one another, which Excel does not allow. Were they kept, one place
 * could be in thousands of them.
 */
export function apart(merges: readonly Merge[], { columns }: { columns: number }): Merge[] {
  /** For each column, the first row below the merged cells so far. */
  const below = new Int32Array(columns);
  const kept = merges
    .toSorted((a, b) => a.row - b.row || a.column - b.column)
    .filter((area) => {
      const [from, to] = [area.column, Math.min(area.column + area.columns, columns)];
      if (below.subarray(from, to).some((row) => row > area.row)) return false;
      below.fill(area.row + area.rows, from, to);
      return true;
    });
  return kept;
}
