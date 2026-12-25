/** Places in a sheet, as its cells are named. */

/** Cells drawn as one. Rows and columns count from 0. */
export type Merge = { row: number; column: number; rows: number; columns: number };

/** Excel's own ends of a sheet. */
export const [MOST_ROWS, MOST_COLUMNS] = [1_048_576, 16_384];
/** `B12` as a row and a column from 0. */
export function placeOf(reference: string): { row: number; column: number } | undefined {
  const [, letters, digits] = /^\$?([a-z]{1,3})\$?(\d{1,7})$/iu.exec(reference) ?? [];
  if (letters === undefined) return undefined;
  const places = letters
    .toUpperCase()
    .split('')
    .map((letter) => (letter.codePointAt(0) ?? 0) - 64);
  const column = places.reduce((sum, place) => sum * 26 + place, 0);
  const row = Number(digits);
  if (row < 1 || row > MOST_ROWS || column > MOST_COLUMNS) return undefined;
  return { row: row - 1, column: column - 1 };
}

/** `B2:D4`, or a single cell. */
export function areaOf(reference: string | undefined): Merge | undefined {
  const [from = '', to = from] = (reference ?? '').split(':');
  const [start, end] = [placeOf(from), placeOf(to)];
  if (start === undefined || end === undefined) return undefined;
  const [row, column] = [Math.min(start.row, end.row), Math.min(start.column, end.column)];
  return {
    row,
    column,
    rows: Math.abs(end.row - start.row) + 1,
    columns: Math.abs(end.column - start.column) + 1,
  };
}
