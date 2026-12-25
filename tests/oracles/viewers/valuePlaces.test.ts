/**
 * A comment on a cell of a table, or on a value in JSON, is found again.
 *
 *   the same file                       → the same cell, whatever else has the same text
 *   other rows are put before and after → the same row of the old ones, further down
 *
 * The expected places are known without searching: the newer file is put together here around the old one, from
 * texts that are not in it, so how far a row moves is counted while it is built.
 *
 * Not covered: a row that changed beside the cell; tests/ui/files/valuePlaces.test.ts has examples.
 */
import { expect } from 'bun:test';

import { array, constantFrom, integer, tuple, type Arbitrary } from 'fast-check';

import { locateCells, placeOfCell } from '../../../packages/ui/jsx/lib/csvPlaces';
import type { CsvSheet } from '../../../packages/ui/jsx/lib/csvSheet';
import { readJson } from '../../../packages/ui/jsx/lib/json';
import { locateValues, placeOfValue } from '../../../packages/ui/jsx/lib/jsonPlaces';
import { oracle } from '../oracle';

type Rows = string[][];
type Input = [old: Rows, before: Rows, after: Rows, row: number, column: number];

/** Few texts, so that equal cells and equal rows come often. */
const OLD = constantFrom('0', '1', 'a', '', ' b ', '期😀', 'a long text that is told by itself');
const NEW = constantFrom('x', 'y', '');
const COLUMNS = 3;
const rowsOf = (cell: Arbitrary<string>, minLength: number) =>
  array(array(cell, { minLength: COLUMNS, maxLength: COLUMNS }), { minLength, maxLength: 5 });

const inputs = tuple(
  rowsOf(OLD, 1),
  rowsOf(NEW, 0),
  rowsOf(NEW, 0),
  integer({ min: 0, max: 4 }),
  integer({ min: 0, max: COLUMNS - 1 }),
);
const edges: Input[] = [
  [[['0', '', '']], [], [], 0, 0],
  // The same row twice, and the same cell twice in one
  [
    [
      ['0', '0', '0'],
      ['0', '0', '0'],
    ],
    [],
    [],
    1,
    1,
  ],
  [[['a', '0', '1']], [['x', 'y', 'x']], [], 0, 1],
  [[['', '', '']], [], [], 0, 1],
];
const AUTHORITY =
  'docs/ui/components/comments.md "In a newer file": what is still there is found again, and a comment is never moved to a place that only looks the same';

const sheetOf = (rows: Rows): CsvSheet => ({
  columns: Array.from({ length: COLUMNS }, (_, i) => ({ id: String(i), title: `T${i}` })),
  rows,
});

oracle<Input>({
  law: 'A cell is found in the same table at its own place',
  authority: AUTHORITY,
  inputs,
  edges,
  check: async (input) => {
    const [old, at, column] = [input[0], input[3], input[4]];
    const row = at % old.length;
    const place = placeOfCell(sheetOf(old), { row, column });
    const threads = [{ id: 'a', place, entries: [] }];
    expect(locateCells(sheetOf(old), threads).get('a')).toMatchObject({ row, column });
  },
});

oracle<Input>({
  law: 'With other rows around the old ones, a cell with a text is found in an equal row or is lost',
  authority: AUTHORITY,
  inputs,
  edges,
  check: async ([old, before, after, at, column]) => {
    const row = at % old.length;
    const own = old[row] ?? [];
    const place = placeOfCell(sheetOf(old), { row, column });
    // An empty cell has nothing to go by
    if (own[column]?.trim() === '') return;
    const newer = sheetOf([...before, ...old, ...after]);
    const spot = locateCells(newer, [{ id: 'a', place, entries: [] }]).get('a');
    const isAlone = own.every((text, i) => i === column || text.trim() === '');
    if (spot === 'lost') {
      // Only a short text with nothing beside it cannot be told from another one
      expect(isAlone).toBe(true);
      return;
    }
    const found = newer.rows[spot?.row ?? -1] ?? [];
    expect(found[spot?.column ?? -1]?.trim()).toBe(own[column]?.trim());
    if (!isAlone && (own[column]?.length ?? 0) < 24) expect(found).toEqual(own);
  },
});

oracle<Input>({
  law: 'A value is found in the same JSON at its own path',
  authority: AUTHORITY,
  inputs,
  edges,
  check: async (input) => {
    const [old, at, column] = [input[0], input[3], input[4]];
    const row = at % old.length;
    const text = JSON.stringify(old.map(([a, b, c]) => ({ a, b, c })));
    const { root } = readJson(text);
    if (root === undefined) throw new Error('not JSON');
    const path = `$[${row}].${'abc'.charAt(column)}`;
    const id = `/${row}/${column}`;
    const place = placeOfValue(text, root, path, id);
    expect(place.path).toBe(path);
    const threads = [{ id: 'a', place, entries: [] }];
    expect(locateValues(text, root, threads).get('a')).toMatchObject({ id });
  },
});
