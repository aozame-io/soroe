/** The cell the keys lead to in a grid. */
import { describe, expect, test } from 'bun:test';

import { cellAfter, cellForKey, isTyped } from '../../../packages/ui/jsx/lib/gridCells';

const NO_KEYS = { ctrlKey: false, metaKey: false, altKey: false };
const SIZE = { rows: 30, columns: 4 };

describe('the cell a key leads to', () => {
  const at = { row: 12, column: 1 };
  const to = (key: string, more: object = {}, rtl = false, from = at) =>
    cellForKey({ key, ...NO_KEYS, ...more }, from, SIZE, rtl);
  test('the arrows go to the cell beside, the other way where text runs to the left', () => {
    expect(to('ArrowUp')).toEqual({ row: 11, column: 1 });
    expect(to('ArrowDown')).toEqual({ row: 13, column: 1 });
    expect(to('ArrowLeft')).toEqual({ row: 12, column: 0 });
    expect(to('ArrowRight')).toEqual({ row: 12, column: 2 });
    expect(to('ArrowLeft', {}, true)).toEqual({ row: 12, column: 2 });
    expect(to('ArrowRight', {}, true)).toEqual({ row: 12, column: 0 });
  });
  test('they stop at the edges', () => {
    expect(to('ArrowUp', {}, false, { row: 0, column: 0 })).toEqual({ row: 0, column: 0 });
    expect(to('ArrowRight', {}, false, { row: 29, column: 3 })).toEqual({ row: 29, column: 3 });
  });
  test('Home and End go to the ends of the row, with Ctrl or Command to those of the grid', () => {
    expect(to('Home')).toEqual({ row: 12, column: 0 });
    expect(to('End')).toEqual({ row: 12, column: 3 });
    expect(to('Home', { ctrlKey: true })).toEqual({ row: 0, column: 0 });
    expect(to('End', { metaKey: true })).toEqual({ row: 29, column: 3 });
  });
  test('Page Up and Page Down go ten rows, or as far as there are rows', () => {
    expect(to('PageUp')).toEqual({ row: 2, column: 1 });
    expect(to('PageDown')).toEqual({ row: 22, column: 1 });
    expect(to('PageDown', {}, false, { row: 25, column: 1 })).toEqual({ row: 29, column: 1 });
  });
  test('other keys, keys with Alt, and a grid without cells have nowhere to go', () => {
    expect(to('a')).toBeUndefined();
    expect(to('ArrowLeft', { altKey: true })).toBeUndefined();
    expect(cellForKey({ key: 'ArrowDown', ...NO_KEYS }, at, { rows: 0, columns: 4 }, false)).toBe(
      undefined,
    );
    expect(cellForKey({ key: 'ArrowDown', ...NO_KEYS }, at, { rows: 3, columns: 0 }, false)).toBe(
      undefined,
    );
  });
});

describe('a key that writes', () => {
  test('is one sign without Ctrl, Command or Alt, and not the space', () => {
    expect(['a', '5', 'あ', '😀'].map((key) => isTyped({ key, ...NO_KEYS }))).toEqual([
      true,
      true,
      true,
      true,
    ]);
    expect(
      [
        { key: 'Enter' },
        { key: ' ' },
        { key: 'c', ctrlKey: true },
        { key: 'v', metaKey: true },
        { key: 'x', altKey: true },
      ].map((keys) => isTyped({ ...NO_KEYS, ...keys })),
    ).toEqual([false, false, false, false, false]);
  });
});

describe('the cell after an edit', () => {
  const at = { row: 1, column: 1 };
  const size = { rows: 3, columns: 3 };
  test('is below after Enter and beside after Tab, the other way with Shift', () => {
    expect(cellAfter('Enter', false, at, size)).toEqual({ row: 2, column: 1 });
    expect(cellAfter('Enter', true, at, size)).toEqual({ row: 0, column: 1 });
    expect(cellAfter('Tab', false, at, size)).toEqual({ row: 1, column: 2 });
    expect(cellAfter('Tab', true, at, size)).toEqual({ row: 1, column: 0 });
  });
  test('at an edge it is the cell itself', () => {
    expect(cellAfter('Enter', false, { row: 2, column: 1 }, size)).toEqual({ row: 2, column: 1 });
    expect(cellAfter('Tab', true, { row: 1, column: 0 }, size)).toEqual({ row: 1, column: 0 });
  });
});
