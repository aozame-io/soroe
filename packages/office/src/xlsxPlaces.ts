/**
 * Which cell of an Excel file a comment is on, and where that cell is now: the app may show a newer file, in
 * which rows and columns were put before it.
 */
import {
  isSameQuote,
  seekValues,
  valueQuote,
  type Beside,
  type CommentPlace,
  type CommentThread,
  type SheetPlace,
  type Sought,
} from '#soroe-ui';

import type { SheetData } from './sheet';
import { placeOf } from './sheetPlaces';
import type { Workbook } from './workbook';
import { columnName } from './xlsxLook';
import { breather } from './xml';

/** A cell of an Excel file, to be saved as JSON. Its text is kept with it, to find it in a newer file. */
export type XlsxPlace = CommentPlace & {
  /** The name of the sheet. */
  sheet: string;
  /** The cell as Excel names it: `B12`. */
  cell: string;
};

/** Where a comment is now, counted from 0. */
export type CellSpot = SheetPlace | 'lost';

/** One sheet, and the workbook that knows its looks. */
export type Sheet = { book: Workbook; data: SheetData };

export const cellName = ({ row, column }: SheetPlace): string => `${columnName(column)}${row + 1}`;

/** The text that a place is told by. It is the same for readers in every language, as their dates differ. */
const textOf = ({ book, data }: Sheet, row: number, column: number): string =>
  book.shown(data.cell(row, column), 'en').text;

const besideIn = (sheet: Sheet, { row, column }: SheetPlace): Beside => ({
  at: column,
  count: sheet.data.columns,
  text: (i) => textOf(sheet, row, i),
});

/** What is saved of a cell. */
export function placeOfCell(sheet: Sheet, name: string, at: SheetPlace): XlsxPlace {
  const quote = valueQuote(textOf(sheet, at.row, at.column), besideIn(sheet, at));
  return { sheet: name, cell: cellName(at), ...(quote === undefined ? {} : { quote }) };
}

/** Cells that are drawn as one are told by the first of them. */
export function firstOf({ data }: Sheet, at: SheetPlace): SheetPlace {
  const merge = data.merges.find(
    ({ row, column, rows, columns }) =>
      at.row >= row && at.row < row + rows && at.column >= column && at.column < column + columns,
  );
  return merge === undefined ? at : { row: merge.row, column: merge.column };
}

/**
 * Finds the cells of the comments on one sheet, a piece at a time so that the page stays alive. An empty cell
 * has no words to go by: it stays where it was.
 */
export async function locateCells(
  sheet: Sheet,
  threads: readonly Pick<CommentThread<XlsxPlace>, 'id' | 'place'>[],
  signal: AbortSignal,
): Promise<ReadonlyMap<string, CellSpot>> {
  const { rows, columns } = sheet.data;
  const located = new Map<string, CellSpot>();
  const missing = new Map<string, Sought<SheetPlace>>();
  threads.forEach(({ id, place }) => {
    const { quote } = place;
    const cell = placeOf(place.cell);
    const isThere = cell !== undefined && cell.row < rows && cell.column < columns;
    if (quote === undefined) located.set(id, isThere ? cell : 'lost');
    else if (isThere && isSameQuote(placeOfCell(sheet, place.sheet, cell).quote, quote))
      located.set(id, cell);
    else {
      const from = cell ?? { row: 0, column: 0 };
      missing.set(id, {
        quote,
        fits: () => true,
        far: ({ row, column }) =>
          Math.abs(row - from.row) + Math.abs(column - from.column) / (columns + 1),
      });
    }
  });
  if (missing.size === 0) return located;
  const seek = seekValues([...missing.values()]);
  const breathe = breather(signal);
  // oxlint-disable-next-line no-restricted-syntax -- lets the page draw between two rows
  for (let row = 0; row < rows; row += 1) {
    // oxlint-disable-next-line no-await-in-loop -- as above
    if (breathe.isDue()) await breathe.pause();
    // oxlint-disable-next-line no-restricted-syntax -- runs for every cell of the sheet
    for (let column = 0; column < columns; column += 1) {
      const text = textOf(sheet, row, column);
      if (text !== '') seek.offer(text, { row, column }, () => besideIn(sheet, { row, column }));
    }
  }
  const found = seek.found();
  [...missing.keys()].forEach((id, i) => {
    located.set(id, found[i] ?? 'lost');
  });
  return located;
}
