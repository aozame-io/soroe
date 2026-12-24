/** What a `SheetView` takes (./sheetView.tsx). */
import type { ReactNode } from '#jsx';

import type { SheetPlace } from './sheetNav';
import type { SheetMerge } from './sheetTracks';
import type { SheetColumn, SheetStyle } from './sheetTypes';
import type { Sort } from './tableRows';

export type SheetViewProps = {
  /** What is in it, for screen readers. */
  label: string;
  columns: readonly SheetColumn[];
  /** The texts of the cells, row by row; or how many rows there are and a function that gives a text. */
  rows:
    | readonly (readonly string[])[]
    | { count: number; text: (row: number, column: number) => string };
  /** What stands in front of a row, else its number from 1. */
  rowTitle?: ((row: number) => string) | undefined;
  /** The height of the rows in pixels, or of each one. With 0 a row is hidden. Else 28. */
  rowHeight?: number | ((row: number) => number) | undefined;
  /** Draws what is in a cell, in place of its text. */
  cell?: ((text: string, row: number, column: number) => ReactNode) | undefined;
  /** The look of a cell: its color, its lines, how its text is aligned. */
  cellStyle?: ((row: number, column: number) => SheetStyle) | undefined;
  /** Cells that are one. Rows and columns count from 0. */
  merges?: readonly SheetMerge[] | undefined;
  /** The first rows and columns that stay in sight. Not where they would take more than half of it. */
  frozen?: { rows?: number | undefined; columns?: number | undefined } | undefined;
  /** Light in the dark theme too, for cells that bring their own colors. */
  paper?: boolean | undefined;
  /** Something at the end of a cell, such as the pin of a comment. The titles are in row -1. */
  mark?: ((row: number, column: number) => ReactNode) | undefined;
  /** Words to mark in the cells. */
  query?: string | readonly string[] | undefined;
  /** Which column the rows are sorted by, for the arrow in its head. */
  sort?: Sort | null | undefined;
  /** The head of a column was pressed. Without it the heads only name the columns. */
  onSort?: ((sort: Sort) => void) | undefined;
  /** Another cell was chosen, with a press or the keys. The titles are in row -1. */
  onChoose?: ((at: SheetPlace) => void) | undefined;
  /** While somebody is asked to point at a cell: the next press or Enter is for this. */
  onPick?: ((at: SheetPlace) => void) | undefined;
  /** Chooses a cell and brings it into sight, each time it is another object. */
  goTo?: SheetPlace | undefined;
  /** Buttons for what is chosen, beside `Copy`. */
  actions?: ReactNode;
  /** For its place on the page, such as the height. */
  className?: string | undefined;
};
