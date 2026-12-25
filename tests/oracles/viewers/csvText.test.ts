/**
 * A table that is written as CSV is read back as it was, whatever is in its cells. And cells that are
 * copied from a `SheetView` are such a table, with tabs.
 */
import { expect } from 'bun:test';

import { array, boolean, constantFrom, integer, record, string } from 'fast-check';

import { parseCsv } from '../../../packages/ui/jsx/lib/csv';
import { copiedCells } from '../../../packages/ui/jsx/lib/sheetNav';
import { oracle } from '../oracle';

type Written = { rows: string[][]; separator: string; line: string; all: boolean; end: boolean };

/** RFC 4180: a cell with a separator, a quote or a line break is in quotes, and quotes in it are doubled. */
const written = ({ rows, separator, line, all, end }: Written): string =>
  rows
    .map((row) =>
      row
        .map((cell) => {
          const needs =
            all ||
            (row.length === 1 && cell === '') ||
            [separator, '"', '\n', '\r'].some((sign) => cell.includes(sign));
          return needs ? `"${cell.split('"').join('""')}"` : cell;
        })
        .join(separator),
    )
    .join(line) + (end ? line : '');

const cell = string({
  unit: constantFrom('a', 'é', '表', '1', ' ', ',', ';', '\t', '|', '"', '\n', '\r', '=', '#'),
  maxLength: 5,
});
const edge = (rows: string[][], more: Partial<Written> = {}): Written => ({
  rows,
  separator: ',',
  line: '\r\n',
  all: false,
  end: true,
  ...more,
});

oracle({
  law: 'Reading a CSV text gives the cells it was written from',
  authority: 'RFC 4180, and docs/ui/components/viewers.md: "It shows what the file says"',
  inputs: record({
    rows: array(array(cell, { minLength: 1, maxLength: 4 }), { minLength: 1, maxLength: 5 }),
    separator: constantFrom(',', ';', '\t', '|'),
    line: constantFrom('\n', '\r\n', '\r'),
    all: boolean(),
    end: boolean(),
  }),
  edges: [
    edge([['']]),
    edge([['a', '']], { end: false }),
    edge([['', '']], { end: false }),
    edge([['a', 'b'], ['']], { end: false }),
    edge([['"'], ['""']]),
    edge([['a\r\nb', ',']]),
    edge([['sep=;'], ['a']], { all: true }),
  ],
  check: async (input) => {
    expect(parseCsv(written(input), input.separator).rows).toEqual(input.rows);
  },
});

oracle({
  law: 'Several cells that are copied are the same cells where they are pasted',
  authority: 'docs/ui/components/viewers.md: "Ctrl+C copies them for a spreadsheet"',
  inputs: record({
    width: integer({ min: 2, max: 4 }),
    cells: array(cell, { minLength: 8, maxLength: 16 }),
  }),
  edges: [{ width: 2, cells: ['', '', '\t', '"', '\n', 'a', '', ''] }],
  check: async ({ width, cells }) => {
    const rows = Array.from({ length: Math.floor(cells.length / width) }, (_, i) =>
      cells.slice(i * width, (i + 1) * width),
    );
    const area = { top: 0, bottom: rows.length - 1, left: 0, right: width - 1 };
    const text = copiedCells(area, (row, column) => rows[row]?.[column] ?? '');
    expect(parseCsv(text, '\t').rows).toEqual(rows);
  },
});
