/** The cells and JSON values that comments are on, in the same file and in a newer one. */
import { describe, expect, test } from 'bun:test';

import { parseCsv } from '../../../packages/ui/jsx/lib/csv';
import { locateCells, placeOfCell, type CsvPlace } from '../../../packages/ui/jsx/lib/csvPlaces';
import { csvSheet, type CsvSheet } from '../../../packages/ui/jsx/lib/csvSheet';
import { readJson, type JsonNode } from '../../../packages/ui/jsx/lib/json';
import { itemWith, jsonItems } from '../../../packages/ui/jsx/lib/jsonItems';
import {
  locateValues,
  placeOfValue,
  type JsonPlace,
} from '../../../packages/ui/jsx/lib/jsonPlaces';

const thread = <Place>(place: Place) => ({ id: 'a', place, entries: [] });

describe('a cell', () => {
  const STOCK = 'Name,State,Count,Price\nMilk,Sold out,0,2.40\nTea,Ordered,0,3.20\nSalt,,0,2.40\n';
  const sheetOf = (text: string): CsvSheet => csvSheet(parseCsv(text).rows, true);
  const saved = (text: string, row: number, column: number): CsvPlace =>
    placeOfCell(sheetOf(text), { row, column });
  /** The row and the column where a place is now, as in the file: the titles are row 0. */
  const now = (text: string, place: CsvPlace): string | undefined => {
    const spot = locateCells(sheetOf(text), [thread(place)]).get('a');
    return typeof spot === 'object' ? `${spot.row + 1}:${spot.column + 1}` : spot;
  };

  test('is saved with its row, its column, its text and what is beside it', () => {
    expect(saved(STOCK, 1, 2)).toEqual({
      row: 2,
      column: 3,
      quote: { text: '0', before: 'Tea\tOrdered\t', after: '\t3.20' },
    });
    expect(saved(STOCK, -1, 0)).toEqual({
      row: 0,
      column: 1,
      quote: { text: 'Name', after: '\tState\tCount\tPrice' },
    });
    expect(saved(STOCK, 2, 1)).toEqual({ row: 3, column: 2 });
  });
  test('goes with its row, although the same text stands where it was', () => {
    const newer = STOCK.replace('Milk,', 'Rice,In stock,0,1.10\nMilk,');
    expect(now(newer, saved(STOCK, 1, 2))).toBe('3:3');
    expect(now(newer, saved(STOCK, 0, 2))).toBe('2:3');
  });
  test('goes with its column, and a title is looked for among the titles', () => {
    const newer =
      'Shop,Name,State,Count,Price\nWest,Name,State,Count,Price\nWest,Tea,Ordered,0,3.20\n';
    expect(now(newer, saved(STOCK, 1, 2))).toBe('2:4');
    expect(now(newer, saved(STOCK, -1, 3))).toBe('0:5');
  });
  test('is lost when it was changed or its row is gone, and not put on another one', () => {
    expect(now(STOCK.replace('Ordered,0', 'Ordered,5'), saved(STOCK, 1, 2))).toBe('lost');
    expect(now(STOCK.replace('Tea,Ordered,0,3.20\n', ''), saved(STOCK, 1, 2))).toBe('lost');
  });
  test('without a text stays at its place while there is one', () => {
    expect(now(STOCK, { row: 3, column: 2 })).toBe('3:2');
    expect(now(STOCK, { row: 4, column: 2 })).toBe('lost');
    expect(now(STOCK, { row: 1, column: 5 })).toBe('lost');
  });
  test('that is alone in its row is only taken where it is the only one', () => {
    const place = saved('Answer\nyes\nno\n', 1, 0);
    expect(now('Answer\nyes\nyes\nno\n', place)).toBe('3:1');
    expect(now('Answer\nno\nyes\nno\n', { ...place, row: 2 })).toBe('lost');
  });
  test('of equal rows is on the nearest one', () => {
    const row = 'a,b,c\n';
    const place = saved(`x,y,z\n${row.repeat(9)}`, 8, 1);
    expect(now(`x,y,z\n${row.repeat(4)}`, place)).toBe('4:2');
  });
  test('with a very long text keeps the beginning of it, without half of a character', () => {
    const long = `${'a'.repeat(499)}😀${'b'.repeat(500)}`;
    const place = saved(`x,y\n${long},1\n`, 0, 0);
    expect(place.quote?.text).toBe('a'.repeat(499));
    expect(now(`x,y\n1,2\n${long},1\n`, place)).toBe('2:1');
  });
  test('is found quickly where the same text stands in every cell', () => {
    const rows = `${Array.from({ length: 20 }, () => '0').join(',')}\n`.repeat(20_000);
    const place = { row: 1, column: 1, quote: { text: '0', before: 'gone away\t' } };
    const from = performance.now();
    expect(now(rows, place)).toBe('lost');
    expect(performance.now() - from).toBeLessThan(3000);
  });
});

describe('a value', () => {
  const ORDER = `{"id": 7, "list": [
    {"name": "Milk", "count": 2, "price": 8.50},
    {"name": "Tea", "count": 2, "price": 8.50}
  ], "note": "ring twice", "a b": {"x": null}, "tags": []}`;
  const rootOf = (text: string): JsonNode => {
    const { root } = readJson(text);
    if (root === undefined) throw new Error('not JSON');
    return root;
  };
  const saved = (text: string, id: string): JsonPlace => {
    const root = rootOf(text);
    return placeOfValue(text, root, itemWith(jsonItems(root), id)?.path ?? '$', id);
  };
  /** The path of the value where a place is now. */
  const now = (text: string, place: JsonPlace): string | undefined => {
    const root = rootOf(text);
    const spot = locateValues(text, root, [thread(place)]).get('a');
    if (typeof spot !== 'object') return spot;
    return spot.id === '' ? '$' : itemWith(jsonItems(root), spot.id)?.path;
  };

  test('is saved with its path, its text and what is beside it', () => {
    expect(saved(ORDER, '/1/1/2')).toEqual({
      path: '$.list[1].price',
      quote: { text: '8.50', before: 'name: "Tea"\tcount: 2\t' },
    });
    // What has others in it has no text of its own
    expect(saved(ORDER, '/1/0')).toEqual({ path: '$.list[0]' });
    expect(saved(ORDER, '')).toEqual({ path: '$' });
    expect(saved('"one"', '/')).toEqual({ path: '$', quote: { text: 'one' } });
  });
  test.each(['/0', '/1', '/1/0/1', '/2', '/3/0', '/4'])('%s is found where it was', (id) => {
    const place = saved(ORDER, id);
    expect(now(ORDER, place)).toBe(place.path);
  });
  test('goes with its neighbours when one is put before them', () => {
    const newer = ORDER.replace('[\n', '[{"name": "Rice", "count": 2, "price": 8.50},\n');
    expect(now(newer, saved(ORDER, '/1/1/2'))).toBe('$.list[2].price');
    expect(now(newer, saved(ORDER, '/1/0/2'))).toBe('$.list[1].price');
  });
  test('is only looked for under its key', () => {
    const newer = ORDER.replaceAll('"price"', '"cost"');
    expect(now(newer, saved(ORDER, '/1/1/2'))).toBe('lost');
  });
  test('at a path without a number stays there while its text is the same', () => {
    expect(now('{"new": true, "id": 7}', saved(ORDER, '/0'))).toBe('$.id');
    expect(now('{"new": true, "id": 8}', saved(ORDER, '/0'))).toBe('lost');
  });
  test('under a key that is there twice is the one with its text', () => {
    const text = '{"a": 1, "a": 2}';
    const spot = locateValues(text, rootOf(text), [thread(saved(text, '/1'))]).get('a');
    expect(typeof spot === 'object' ? spot.id : spot).toBe('/1');
  });
  test('an object stays at its path, and is lost when nothing is there', () => {
    expect(now('{"list": [1]}', { path: '$.list[0]' })).toBe('$.list[0]');
    expect(now('{"list": []}', { path: '$.list[0]' })).toBe('lost');
    expect(now('[]', { path: '$' })).toBe('$');
  });
  test.each(['', 'list', '$.', '$list', String.raw`$["\x"]`, '$.list[', '$.list[-1]'])(
    '%j is no path, and does no harm',
    (path) => {
      expect(now(ORDER, { path })).toBe('lost');
      expect(now(ORDER, { path, quote: { text: '7' } })).toBe('lost');
    },
  );
});
