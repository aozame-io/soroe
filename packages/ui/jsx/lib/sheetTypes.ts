/** What the parts of a `SheetView` share. */
import type { ComponentProps, ReactNode } from '#jsx';

import type { SheetArea, SheetPlace } from './sheetNav';
import type { SheetMerge, Tracks } from './sheetTracks';
import type { Sort } from './tableRows';

/** The width of the column with the numbers of the rows, and the height of the head. */
export const NUMBERS = 56;
export const HEAD = 32;

export type SheetColumn = {
  id: string;
  title: string;
  /** For numbers: at the end, so that the digits stand under each other. */
  end?: boolean;
  /** In pixels, else 120. With 0 the column is hidden. */
  width?: number;
};
export type SheetStyle = ComponentProps<'div'>['style'];

export type SheetCells = {
  id: string;
  columns: readonly SheetColumn[];
  text: (row: number, column: number) => string;
  rowTitle: (row: number) => string;
  cell: ((text: string, row: number, column: number) => ReactNode) | undefined;
  cellStyle: ((row: number, column: number) => SheetStyle) | undefined;
  mark: ((row: number, column: number) => ReactNode) | undefined;
  query: string | readonly string[];
  rowTracks: Tracks;
  columnTracks: Tracks;
  /** The merges that reach into what is drawn. */
  merges: readonly SheetMerge[];
  /** How many columns stay in sight, the numbers of those that are drawn, and of the others. */
  held: number;
  heldDrawn: readonly number[];
  drawn: readonly number[];
  at: SheetPlace | undefined;
  area: SheetArea | undefined;
  sort: Sort | null | undefined;
  canSort: boolean;
};

export const cellId = (id: string, { row, column }: SheetPlace): string =>
  `${id}-${String(row)}-${String(column)}`;
