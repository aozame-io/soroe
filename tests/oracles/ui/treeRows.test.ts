/**
 * A tree that draws its rows in rounds ends up with all of them, in order, and never takes one back.
 *
 *   round 1:  a, b, …100 rows, gap of 4,900      → the rows and the gaps are 5,000 together
 *   round n:  the same rows as the same objects, and more of them
 *   the end:  every row that shows, from top to bottom
 *
 * An open folder whose content did not come has one more row at its end, which says so.
 *
 * The rows that show are worked out here from the tree as it was made, not with the code under test.
 */
import { describe, expect } from 'bun:test';

import { integer, record, uniqueArray } from 'fast-check';

import type { TreeItem } from '../../../packages/ui/jsx/treeNav';
import { createTreeRows, type Part } from '../../../packages/ui/jsx/treeRows';
import { range } from '../../range';
import { oracle } from '../oracle';

type View = { row: string } | { in: string; parts: Part<View>[] };

const flat = (parts: Part<View>[]): (string | number)[] =>
  parts.flatMap((part) => {
    if (typeof part === 'number') return [part];
    return 'row' in part ? [part.row] : flat(part.parts);
  });
const rowsOf = (parts: Part<View>[]): string[] =>
  flat(parts).filter((part) => typeof part === 'string');
const total = (parts: Part<View>[]): number =>
  flat(parts).reduce<number>((sum, part) => sum + (typeof part === 'number' ? part : 1), 0);

/** `folders` items with `files` each. What is in the `failed` ones did not all come. */
const treeOf = (folders: number, files: number, failed: number[]): TreeItem[] =>
  Array.from({ length: folders }, (_, f) => ({
    id: `f${String(f)}`,
    title: `folder ${String(f)}`,
    error: failed.includes(f) ? 'No answer.' : undefined,
    children: Array.from({ length: files }, (__, i) => ({
      id: `f${String(f)}/${String(i)}`,
      title: `file ${String(i)}`,
    })),
  }));

describe('the rows of a tree', () => {
  oracle({
    law: 'For any tree, every round adds rows, keeps those there are, and the last has all that show, in order',
    authority: 'packages/ui/jsx/tree.tsx, "those in sight come first, and the others right after"',
    inputs: record({
      folders: integer({ min: 0, max: 60 }),
      files: integer({ min: 0, max: 30 }),
      open: uniqueArray(integer({ min: 0, max: 59 }), { maxLength: 60 }),
      failed: uniqueArray(integer({ min: 0, max: 59 }), { maxLength: 10 }),
      at: integer({ min: 0, max: 59 }),
    }),
    edges: [
      { folders: 0, files: 0, open: [], failed: [], at: 0 },
      { folders: 2, files: 0, open: [0], failed: [0, 1], at: 0 },
      { folders: 1, files: 0, open: [0], failed: [], at: 0 },
      {
        folders: 60,
        files: 30,
        open: Array.from({ length: 60 }, (_, i) => i),
        failed: [0, 59],
        at: 59,
      },
      { folders: 60, files: 30, open: [59], failed: [59], at: 0 },
    ],
    check: async ({ folders, files, open, failed, at }) => {
      const expected: string[] = [];
      range(0, folders).forEach((f) => {
        expected.push(`f${String(f)}`);
        if (open.includes(f))
          expected.push(...range(0, files).map((i) => `f${String(f)}/${String(i)}`));
        if (open.includes(f) && failed.includes(f)) expected.push(`failed:f${String(f)}`);
      });
      const rows = createTreeRows<TreeItem, View>();
      const shown = rows.shown(
        treeOf(folders, files, failed),
        open.map((f) => `f${String(f)}`),
        ({ error }) => error !== undefined,
      );
      const current = `f${String(at)}`;
      const draw = () =>
        rows.draw(shown, {
          selected: undefined,
          at: current,
          by: undefined,
          row: ({ id }) => ({ row: id }),
          group: (id, parts) => ({ in: id, parts }),
        });
      let before: string[] = [];
      let round = draw();
      // oxlint-disable-next-line no-restricted-syntax -- draws again until the tree is whole, however many rounds it takes
      for (; !round.isWhole; round = draw()) {
        const now = rowsOf(round.parts);
        expect(total(round.parts)).toBe(expected.length);
        expect(now.length).toBeGreaterThan(before.length);
        expect(new Set(now).isSupersetOf(new Set(before))).toBe(true);
        if (expected.includes(current)) expect(now).toContain(current);
        before = now;
      }
      expect(flat(round.parts)).toEqual(expected);
      // Nothing changed: the same objects, which a framework leaves alone
      expect(draw().parts.every((part, i) => part === round.parts[i])).toBe(true);
      await Promise.resolve();
    },
  });
});
