/**
 * Tables of a diagram, over any steps that a person takes in one.
 *
 *   - A table always has as many rows and columns as the steps leave, each cell on its place.
 *   - A merged cell covers a whole rectangle, and no place is covered twice.
 *   - Written to a .drawio file and read again, it is the same table.
 *
 * The rows, columns and places are counted here, from the steps alone.
 */
import { expect } from 'bun:test';

import { array, constantFrom, integer, record } from 'fast-check';

import { guessed } from '../../../packages/diagram/src/draw/text';
import { createCommands } from '../../../packages/diagram/src/editor/commands';
import { createEditor } from '../../../packages/diagram/src/editor/editor';
import { placedAt } from '../../../packages/diagram/src/editor/sizes';
import { LANE_TABLE, stampOf, TITLED_TABLE } from '../../../packages/diagram/src/editor/templates';
import { readDrawio } from '../../../packages/diagram/src/file/read';
import { writeDrawio } from '../../../packages/diagram/src/file/write';
import { newDiagram, type Shape, type Thing } from '../../../packages/diagram/src/model';
import { familyOf } from '../../../packages/diagram/src/shapes/place';
import { gridOf, isTable, type Grid } from '../../../packages/diagram/src/shapes/tables';
import { range } from '../../range';
import { oracle } from '../oracle';

const STEPS = [
  'rowAbove',
  'rowBelow',
  'columnBefore',
  'columnAfter',
  'removeRow',
  'moveRow',
  'moveColumn',
  'merge',
  'split',
  'size',
  'resize',
  'undo',
] as const;
type Step = { act: (typeof STEPS)[number]; a: number; b: number; by: number };
const step = record({
  act: constantFrom(...STEPS),
  a: integer({ min: 0, max: 99 }),
  b: integer({ min: 0, max: 99 }),
  by: integer({ min: 1, max: 6 }),
});
const at = (act: Step['act'], a = 0, b = a, by = 1): Step => ({ act, a, b, by });

const nothing = (): void => undefined;
const gridIn = (things: readonly Thing[]): Grid | undefined => {
  const table = things.find(isTable);
  return table === undefined ? undefined : gridOf(familyOf(things), table);
};
const near = (one: number, other: number): boolean => Math.abs(one - other) < 0.01;

/** That every place of the table is held once, and every box is where its row and column are. */
function expectWhole({ table, rows, cells }: Grid, columns: number, left: number): void {
  const held = cells.map((row) => row.map(() => 0));
  expect(cells.map((row) => row.length)).toEqual(rows.map(() => columns));
  const xs = [left];
  // A column is as wide as its cells that are not merged; the last edge is the table's
  range(1, columns + 1).forEach((j) => {
    const lone = cells.find(
      (row) => row[j - 1]?.hidden === false && row[j - 1]?.params['colspan'] === undefined,
    );
    const own = lone?.[j - 1]?.box;
    xs.push(own === undefined ? Number.NaN : own.x + own.width);
  });
  xs[columns] = table.box.width;
  cells.forEach((row, i) => {
    row.forEach((cell, j) => {
      if (cell.hidden) return;
      const high = cell.params['rowspan'] ?? 1;
      const wide = cell.params['colspan'] ?? 1;
      range(i, i + high).forEach((y) => {
        range(j, j + wide).forEach((x) => {
          const line = held[y];
          const times = line?.[x];
          if (line === undefined || times === undefined) throw new Error('out of the table');
          line[x] = times + 1;
        });
      });
      const height = rows.slice(i, i + high).reduce((sum, { box }) => sum + box.height, 0);
      expect(near(cell.box.height, height)).toBe(true);
      const end = xs[j + wide] ?? Number.NaN;
      if (!Number.isNaN(end)) expect(near(cell.box.x + cell.box.width, end)).toBe(true);
    });
  });
  expect(held).toEqual(cells.map((row) => row.map(() => 1)));
  rows.reduce((y, { box }) => {
    expect(near(box.y, y) && near(box.width, table.box.width)).toBe(true);
    return y + box.height;
  }, rows[0]?.box.y ?? 0);
  const last = rows.at(-1)?.box ?? { y: 0, height: 0 };
  expect(near(last.y + last.height, table.box.height)).toBe(true);
}

const withoutCell = (shape: Shape): Shape => ({ ...shape, kept: undefined });

oracle({
  law: 'a table is whole after any steps, and the same after a file',
  authority: 'docs/ui/diagram.md "Tables"',
  inputs: record({
    kind: constantFrom('table', TITLED_TABLE, LANE_TABLE),
    steps: array(step, { maxLength: 12 }),
  }),
  edges: [
    { kind: 'table', steps: [at('merge', 0, 8), at('rowBelow', 0), at('columnAfter', 0)] },
    // The first row or the last goes from under a merged cell
    { kind: 'table', steps: [at('merge', 0, 4), at('removeRow', 0), at('split', 0)] },
    { kind: 'table', steps: [at('merge', 4, 8), at('removeRow', 8), at('undo')] },
    { kind: LANE_TABLE, steps: [at('merge', 0, 1), at('resize', 0, 0, 1), at('moveRow', 0)] },
    { kind: TITLED_TABLE, steps: [at('merge', 0, 3), at('size', 0, 0, 5), at('moveColumn', 1)] },
  ],
  async check({ kind, steps }) {
    const editor = createEditor(newDiagram(), {
      measure: guessed,
      onChange: nothing,
      onDraw: nothing,
    });
    const commands = createCommands(editor, {
      screen: () => ({ width: 800, height: 600 }),
      newText: () => 'Text',
      visit: nothing,
    });
    commands.add(stampOf(kind, 'Name'), { x: 0, y: 0 });
    const first = gridIn(editor.page().things);
    const left = first?.cells[0]?.[0]?.box.x ?? 0;
    const past: [number, number][] = [];
    let size: [number, number] = [first?.rows.length ?? 0, first?.cells[0]?.length ?? 0];
    // oxlint-disable-next-line no-restricted-syntax -- each step works on what the one before left, and an emptied table ends them
    for (const { act, a, b, by } of steps) {
      const grid = gridIn(editor.page().things);
      if (grid === undefined) break;
      const seen = grid.cells.flat().filter((cell) => !cell.hidden);
      const one = seen[a % seen.length];
      const other = seen[b % seen.length];
      if (one === undefined || other === undefined) throw new Error('no cell to be seen');
      const [rows, columns] = size;
      editor.select([one.id]);
      const before = editor.page();
      if (act === 'rowAbove' || act === 'rowBelow') {
        commands.addLine('row', act === 'rowAbove');
        size = [rows + 1, columns];
      } else if (act === 'columnBefore' || act === 'columnAfter') {
        commands.addLine('column', act === 'columnBefore');
        size = [rows, columns + 1];
      } else if (act === 'removeRow') {
        const high = one.params['rowspan'] ?? 1;
        commands.removeLines('row');
        size = [rows - high, columns];
      } else if (act === 'moveRow') commands.moveLines('row', b % 2 === 0 ? 1 : -1);
      else if (act === 'moveColumn') commands.moveLines('column', b % 2 === 0 ? 1 : -1);
      else if (act === 'merge') {
        editor.select([one.id, other.id]);
        commands.mergeCells();
      } else if (act === 'split') commands.splitCells();
      else if (act === 'size') {
        const box = editor.scene().placed.get(one.id)?.box ?? one.box;
        const pulled = { ...box, width: box.width + by * 7, height: box.height + by * 3 };
        editor.edit((page) => placedAt(page, new Map([[one.id, pulled]])));
      } else if (act === 'resize') {
        editor.select([grid.table.id]);
        commands.resizeTable(b % 2 === 0 ? 'row' : 'column', by);
        size = b % 2 === 0 ? [by, columns] : [rows, by];
      } else if (past.length > 0) {
        editor.undo();
        size = past.pop() ?? size;
      }
      if (act !== 'undo' && editor.page() !== before) past.push([rows, columns]);
      const now = gridIn(editor.page().things);
      expect(now?.rows.length ?? 0).toBe(size[0]);
      if (now !== undefined) expectWhole(now, size[1], left);
    }
    const again = await readDrawio(writeDrawio(editor.diagram()));
    const read = gridIn(again.pages[0]?.things ?? []);
    const last = gridIn(editor.page().things);
    const told = (grid: Grid | undefined) =>
      grid && [grid.table, ...grid.rows, ...grid.cells.flat()].map(withoutCell);
    expect(told(read)).toEqual(told(last));
  },
});
