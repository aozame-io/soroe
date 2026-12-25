/** What a `SheetView` shows of the rows of a CSV text. */
import { numberIn } from './csv';
import { foldText } from './foldText';
import type { SheetColumn } from './sheetTypes';

export type CsvSheet = { columns: SheetColumn[]; rows: string[][] };

/** The name of a column without a title, as spreadsheets have it: A, B … Z, AA, AB. */
export function columnLetters(index: number): string {
  let [left, name] = [index + 1, ''];
  // oxlint-disable-next-line no-restricted-syntax -- a letter at a time: how many there are is known when nothing is left
  while (left > 0) {
    left -= 1;
    name = String.fromCodePoint(65 + (left % 26)) + name;
    left = Math.floor(left / 26);
  }
  return name;
}

/** The rows that tell the width of a column. A longer text further down is cut. */
const MEASURED = 300;
const [NARROWEST, WIDEST] = [64, 320];
/** About the width of a letter, and the room at both sides of a cell. */
const [LETTER, ROOM] = [8, 20];
const ARROW = 20;

/** How many small letters are as wide as a text: a Chinese or Japanese one counts for two. */
function lettersIn(text: string): number {
  // Long enough for the widest column
  const part = text.slice(0, 80);
  return (
    part.length +
    (part.match(/[\u1100-\u11FF\u2E80-\uD7FF\uF900-\uFAFF\uFF00-\uFF60]/gu)?.length ?? 0)
  );
}

type Measured = { letters: number; numbers: boolean; texts: boolean };

/**
 * What is in each column. It goes through the cells that are there and not through every row for every
 * column: one long row among many short ones would make billions of empty ones.
 */
function measured(rows: readonly (readonly string[])[]): Measured[] {
  const columns: Measured[] = [];
  rows.forEach((row, at) => {
    row.forEach((cell, i) => {
      const column = columns[i] ?? { letters: 0, numbers: false, texts: false };
      columns[i] = column;
      if (cell === '') return;
      if (at < MEASURED) column.letters = Math.max(column.letters, lettersIn(cell));
      if (column.texts) return;
      if (numberIn(cell) === undefined) column.texts = true;
      else column.numbers = true;
    });
  });
  return columns;
}

/** The columns with their titles and widths, and the rows without the head. */
export function csvSheet(all: string[][], header: boolean): CsvSheet {
  const titles = header ? (all[0] ?? []) : [];
  const rows = header ? all.slice(1) : all;
  const found = measured(rows);
  const count = Math.max(titles.length, found.length);
  const columns = Array.from({ length: count }, (_, i): SheetColumn => {
    const title = (titles[i] ?? '').trim() || columnLetters(i);
    const { letters = 0, numbers = false, texts = false } = found[i] ?? {};
    const width = Math.max(letters * LETTER, lettersIn(title) * LETTER + ARROW) + ROOM;
    return {
      id: String(i),
      title,
      end: numbers && !texts,
      width: Math.min(WIDEST, Math.max(NARROWEST, width)),
    };
  });
  return { columns, rows };
}

/** The text of a row to search in, made once: a file has many rows, and each letter searches all. */
const folded = new WeakMap<readonly string[], string>();
function searched(row: readonly string[]): string {
  const known = folded.get(row);
  if (known !== undefined) return known;
  const text = foldText(row.join('\n'));
  folded.set(row, text);
  return text;
}

/** Those of the rows that have every word in them, in the order they come. */
export const matchingRows = (
  rows: readonly (readonly string[])[],
  order: readonly number[],
  words: readonly string[],
): readonly number[] =>
  words.length === 0
    ? order
    : order.filter((at) => {
        const text = searched(rows[at] ?? []);
        return words.every((word) => text.includes(word));
      });
