/**
 * What a FileBrowser promises about its files, whatever the files are.
 *
 *   sortFiles(files, by size)                      → folders first, each file once
 *   choose(order, anchor c, 'a', 'range')          → everything from a to c, in the order shown
 *   placeForKey('ArrowDown', 3 of 5, 2 columns)    → the last file: the row below is shorter
 *   formatBytes(999_999)                           → '1 MB', never '1,000 kB'
 *
 * The expected answers are worked out one file at a time, by where it stands; never with the code
 * that is tested.
 */
import { expect } from 'bun:test';

import { array, boolean, constantFrom, integer, nat, record, tuple } from 'fast-check';

import { choose, placeForKey } from '../../../packages/ui/jsx/lib/fileChoices';
import { formatBytes, sortFiles, type FileItem } from '../../../packages/ui/jsx/lib/files';
import { oracle } from '../oracle';

const AUTHORITY = 'docs/ui/components/files.md, "Choosing files"';
const ORDER = ['a', 'b', 'c', 'd', 'e', 'f'];
const id = constantFrom(...ORDER);

type Direction = 'ascending' | 'descending';
oracle<[{ isFolder: boolean; size: number }[], string, Direction]>({
  law: 'for every order asked for, folders come before files, and each is there once',
  authority: 'docs/ui/components/files.md, "The order"',
  inputs: tuple(
    array(record({ isFolder: boolean(), size: integer({ min: 0, max: 3 }) }), { maxLength: 9 }),
    constantFrom('name', 'size', 'modified'),
    constantFrom<Direction[]>('ascending', 'descending'),
  ),
  edges: [
    [[], 'name', 'ascending'],
    [
      [
        { isFolder: false, size: 0 },
        { isFolder: true, size: 3 },
      ],
      'size',
      'descending',
    ],
  ],
  check: async ([files, column, direction]) => {
    const items = files.map(({ isFolder, size }, at): FileItem => ({
      id: String(at),
      name: `File ${String(at)}`,
      ...(isFolder ? { kind: 'folder' } : { size }),
    }));
    const sorted = sortFiles(items, { column, direction }, 'en');
    expect(sorted.map((item) => Number(item.id)).toSorted((a, b) => a - b)).toEqual([
      ...files.keys(),
    ]);
    const folders = files.filter(({ isFolder }) => isFolder).length;
    expect(sorted.slice(0, folders).every(({ kind }) => kind === 'folder')).toBe(true);
    expect(sorted.slice(folders).some(({ kind }) => kind === 'folder')).toBe(false);
    await Promise.resolve();
  },
});

oracle<[string[], string, string]>({
  law: 'for every range, exactly the files between its two ends are chosen, and its start stays',
  authority: AUTHORITY,
  inputs: tuple(array(id, { maxLength: 4 }), id, id),
  edges: [
    [[], 'a', 'f'],
    [['b'], 'f', 'a'],
    [['a', 'f'], 'c', 'c'],
  ],
  check: async ([selected, anchor, to]) => {
    const next = choose(ORDER, { selected, anchor }, to, 'range');
    const ends = [anchor, to].toSorted((a, b) => a.localeCompare(b));
    const [first = '', last = ''] = ends;
    expect(next).toEqual({
      selected: ORDER.filter((one) => one >= first && one <= last),
      anchor,
    });
    await Promise.resolve();
  },
});

oracle<[string[], string]>({
  law: 'for every file, choosing it twice with Ctrl leaves the others as they were',
  authority: AUTHORITY,
  inputs: tuple(array(id, { maxLength: 6 }), id),
  edges: [
    [[], 'a'],
    [['a'], 'a'],
  ],
  check: async ([some, one]) => {
    const selected = [...new Set(some)];
    const once = choose(ORDER, { selected, anchor: undefined }, one, 'toggle');
    expect(once.selected.includes(one)).toBe(!selected.includes(one));
    const twice = choose(ORDER, once, one, 'toggle');
    expect(new Set(twice.selected)).toEqual(new Set(selected));
    await Promise.resolve();
  },
});

oracle<[number, number, number, string, boolean]>({
  law: 'for every grid, an arrow leads to the file on that side, and never out of the list',
  authority: AUTHORITY,
  inputs: tuple(
    integer({ min: 1, max: 20 }),
    integer({ min: 1, max: 6 }),
    nat(19),
    constantFrom('ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'),
    boolean(),
  ),
  edges: [
    [1, 1, 0, 'ArrowDown', false],
    [5, 2, 3, 'ArrowDown', false],
    [5, 2, 4, 'ArrowDown', false],
    [6, 3, 1, 'ArrowUp', false],
    [6, 3, 2, 'ArrowRight', true],
  ],
  check: async ([count, columns, some, key, rtl]) => {
    const at = some % count;
    const to = placeForKey(key, at, { count, columns, rtl }) ?? at;
    const isAside = key === 'ArrowLeft' || key === 'ArrowRight';
    if (columns === 1 && isAside) {
      expect(to).toBe(at);
      return;
    }
    expect(to).toBeGreaterThanOrEqual(0);
    expect(to).toBeLessThan(count);
    const row = (place: number): number => Math.floor(place / columns);
    if (isAside) {
      const by = (key === 'ArrowRight') === rtl ? -1 : 1;
      expect(to).toBe(at + by < 0 || at + by >= count ? at : at + by);
    } else if (key === 'ArrowUp') {
      expect(row(to)).toBe(Math.max(row(at) - 1, 0));
      expect(to % columns).toBe(at % columns);
    } else {
      expect(row(to)).toBe(Math.min(row(at) + 1, row(count - 1)));
      // The same column, or the last file where the row below ends before it
      if (to !== count - 1) expect(to % columns).toBe(at % columns);
    }
    await Promise.resolve();
  },
});

const UNITS = ['byte', 'bytes', 'B', 'kB', 'MB', 'GB', 'TB', 'PB'];
const FACTORS: Readonly<Record<string, number>> = { kB: 1e3, MB: 1e6, GB: 1e9, TB: 1e12, PB: 1e15 };

oracle({
  law: 'for every size, the words have a number below 1,000 that is within 5% of it',
  authority: 'docs/ui/components/files.md, "Sizes"',
  inputs: tuple(integer({ min: 1, max: 999_999 }), constantFrom(1, 1000, 1e6, 1e9)).map(
    ([amount, by]) => amount * by,
  ),
  edges: [1, 999, 1000, 9949, 9950, 9999, 99_949, 999_499, 999_500, 999_999, 1e6, 1e12],
  check: async (bytes) => {
    const [, amount = '', unit = ''] = /^(\S+) (\S+)$/u.exec(formatBytes(bytes, 'en')) ?? [];
    expect(UNITS).toContain(unit);
    expect(amount).toMatch(/^\d{1,3}(?:\.\d)?$/u);
    const read = Number(amount) * (FACTORS[unit] ?? 1);
    expect(Math.abs(read - bytes) / bytes).toBeLessThanOrEqual(0.05);
    await Promise.resolve();
  },
});
