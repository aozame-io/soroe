/**
 * What a table promises about the order and the choice of its rows, whatever the rows are.
 *
 *   sortRows(rows, by size, ascending)  → every row once; amounts never go down; rows without an
 *                                         amount last; equal rows in the order they came
 *   filterRows(rows, size 3..7)         → the rows with 3 ≤ size ≤ 7, in the order they came
 *   filter "ＡＢ" on "xabx"              → found: width and case do not count
 *
 * The expected answers are read off the result (is it in order?) or worked out row by row with a
 * plain comparison, never with the sorting or filtering code.
 *
 * Not covered: the order of text in a language, which is `Intl.Collator`'s.
 */
import { expect } from 'bun:test';

import { array, constantFrom, integer, option, record, string, tuple } from 'fast-check';

import { filterRows, sortRows } from '../../../packages/ui/jsx/lib/tableRows';
import { oracle } from '../oracle';

type Row = { id: number; size: number | undefined };
const AUTHORITY = 'docs/ui/components/data.md, "Sorting and filtering"';
const columns = [{ id: 'size', value: ({ size }: Row) => size }];
const sizes = array(option(integer({ min: -5, max: 5 }), { nil: undefined }), { maxLength: 12 });
const rowsOf = (all: readonly (number | undefined)[]): Row[] =>
  all.map((size, id) => ({ id, size }));
const direction = constantFrom('ascending' as const, 'descending' as const);

oracle<[(number | undefined)[], 'ascending' | 'descending']>({
  law: 'for every list of rows, sorting keeps each row once, in order, the empty ones last, equal ones as they came',
  authority: AUTHORITY,
  inputs: tuple(sizes, direction),
  edges: [
    [[], 'ascending'],
    [[undefined, 1, undefined, 1, 0], 'descending'],
    [[2, 2, 2], 'descending'],
    [[-1, 0, 1], 'ascending'],
  ],
  check: async ([all, way]) => {
    const rows = rowsOf(all);
    const sorted = sortRows(rows, columns, { column: 'size', direction: way });
    expect(sorted.map(({ id }) => id).toSorted((a, b) => a - b)).toEqual(rows.map(({ id }) => id));
    const turn = way === 'ascending' ? 1 : -1;
    for (const [i, row] of sorted.entries()) {
      const next = sorted[i + 1];
      if (next === undefined) break;
      if (row.size === undefined) expect(next.size).toBeUndefined();
      else if (next.size !== undefined)
        expect(turn * (next.size - row.size)).toBeGreaterThanOrEqual(0);
      if (row.size === next.size) expect(next.id).toBeGreaterThan(row.id);
    }
    await Promise.resolve();
  },
});

oracle({
  law: 'for every range, filtering leaves the rows inside it, ends included, in the order they came',
  authority: AUTHORITY,
  inputs: tuple(
    sizes,
    record({
      min: option(integer({ min: -6, max: 6 }), { nil: undefined }),
      max: option(integer({ min: -6, max: 6 }), { nil: undefined }),
    }),
  ),
  edges: [
    [[1, undefined, 2], { min: undefined, max: undefined }],
    [[1, undefined, 2, 3], { min: 2, max: 2 }],
    [[1, 2], { min: 3, max: 0 }],
    [[0, -1], { min: 0, max: undefined }],
  ],
  check: async ([all, { min, max }]) => {
    const rows = rowsOf(all);
    const isAsking = min !== undefined || max !== undefined;
    const expected = rows.filter(
      ({ size }) =>
        !isAsking ||
        (size !== undefined &&
          (min === undefined || size >= min) &&
          (max === undefined || size <= max)),
    );
    expect(filterRows(rows, columns, { size: { min, max } })).toEqual(expected);
    await Promise.resolve();
  },
});

const LETTERS = 'abcxyz019'.split('');
const WIDE = (text: string): string =>
  text.replaceAll(/[!-~]/gu, (letter) =>
    String.fromCodePoint((letter.codePointAt(0) ?? 0) + 0xfe_e0),
  );
const word = string({ unit: constantFrom(...LETTERS), minLength: 1, maxLength: 4 });
const around = string({ unit: constantFrom(...LETTERS, ' '), maxLength: 4 });

oracle<[string, string, string, number]>({
  law: 'for every text that holds a word, a filter finds it in capitals and in full width too',
  authority: AUTHORITY,
  inputs: tuple(around, word, around, integer({ min: 0, max: 2 })),
  edges: [
    ['', 'a', '', 2],
    [' ', '0', ' ', 2],
    ['x', 'abc', 'y', 1],
  ],
  check: async ([before, inner, after, how]) => {
    const typed = [inner, inner.toUpperCase(), WIDE(inner)][how] ?? inner;
    const rows = [{ id: 0, name: `${before}${inner}${after}` }];
    const by = [{ id: 'name', value: ({ name }: { name: string }) => name }];
    expect(filterRows(rows, by, { name: { text: typed } })).toEqual(rows);
    await Promise.resolve();
  },
});
