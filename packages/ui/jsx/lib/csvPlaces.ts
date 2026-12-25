/** Where in a table a comment is, and where that cell is in a newer file. */
import type { CommentPlace, CommentThread } from './commentTypes';
import type { CsvSheet } from './csvSheet';
import type { SheetPlace } from './sheetNav';
import { isSameQuote, seekValues, valueQuote, type Beside, type Sought } from './valueQuotes';

/** A cell of a table, to be saved as JSON. Its text is kept with it, to find it in a newer file. */
export type CsvPlace = CommentPlace & {
  /** The number in front of the row, from 1. The titles are in row 0. */
  row: number;
  /** From 1. */
  column: number;
};

/** Where a comment is now, counted from 0 and with the titles in row -1. */
export type CellSpot = SheetPlace | 'lost';

const rowOf = ({ columns, rows }: CsvSheet, row: number): readonly string[] =>
  row < 0 ? columns.map(({ title }) => title) : (rows[row] ?? []);
const besideIn = (cells: readonly string[], at: number): Beside => ({
  at,
  count: cells.length,
  text: (i) => cells[i] ?? '',
});

/** What is saved of a cell. */
export function placeOfCell(sheet: CsvSheet, { row, column }: SheetPlace): CsvPlace {
  const cells = rowOf(sheet, row);
  const quote = valueQuote(cells[column] ?? '', besideIn(cells, column));
  return { row: row + 1, column: column + 1, ...(quote === undefined ? {} : { quote }) };
}

/** What was found in a file. Threads come anew with each reply, and their places stay the same. */
const cache = new WeakMap<CsvSheet, Map<string, CellSpot>>();

/** Finds the cells of comments. An empty one has no words to go by: it stays where it was. */
export function locateCells(
  sheet: CsvSheet,
  threads: readonly CommentThread<CsvPlace>[],
): Map<string, CellSpot> {
  const known = cache.get(sheet) ?? new Map<string, CellSpot>();
  cache.set(sheet, known);
  const missing = new Map<string, Sought<SheetPlace>>();
  threads.forEach(({ place }) => {
    const key = JSON.stringify(place);
    if (known.has(key)) return;
    const { quote } = place;
    const cell: SheetPlace = { row: place.row - 1, column: place.column - 1 };
    const isThere =
      cell.row >= -1 &&
      cell.row < sheet.rows.length &&
      cell.column >= 0 &&
      cell.column < sheet.columns.length;
    if (quote === undefined) known.set(key, isThere ? cell : 'lost');
    else if (isThere && isSameQuote(placeOfCell(sheet, cell).quote, quote)) known.set(key, cell);
    else
      missing.set(key, {
        quote,
        // A title is looked for among the titles
        fits: ({ row }) => row < 0 === cell.row < 0,
        far: ({ row, column }) =>
          Math.abs(row - cell.row) + Math.abs(column - cell.column) / (sheet.columns.length + 1),
      });
  });
  if (missing.size > 0) {
    const seek = seekValues([...missing.values()]);
    // oxlint-disable-next-line no-restricted-syntax -- runs for every row of the file, from the titles (-1) on
    for (let row = -1; row < sheet.rows.length; row += 1) {
      const cells = rowOf(sheet, row);
      cells.forEach((text, column) => {
        seek.offer(text, { row, column }, () => besideIn(cells, column));
      });
    }
    const found = seek.found();
    [...missing.keys()].forEach((key, i) => {
      known.set(key, found[i] ?? 'lost');
    });
  }
  return new Map(threads.map(({ id, place }) => [id, known.get(JSON.stringify(place)) ?? 'lost']));
}
