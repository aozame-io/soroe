/** Tables: rows, columns and merged cells, and that everything keeps its place whatever is done to it. */
import { describe, expect, test } from 'bun:test';

import { guessed } from '../src/draw/text';
import { createCommands } from '../src/editor/commands';
import { createEditor } from '../src/editor/editor';
import { withTextLook } from '../src/editor/edits';
import { placedAt } from '../src/editor/sizes';
import { lookSeen, withTableLook, withTableText } from '../src/editor/tableLooks';
import { LANE_TABLE, stampOf, TITLED_TABLE } from '../src/editor/templates';
import { readDrawio } from '../src/file/read';
import { writeDrawio } from '../src/file/write';
import { newDiagram, plain, richOf, type Shape } from '../src/model';
import { familyOf } from '../src/shapes/place';
import { gridOf, isTable, type Grid } from '../src/shapes/tables';

const nothing = (): void => undefined;
/** An editor with a table on its page, whose cells say their place: `00` is the first. */
function start(kind = 'table') {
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
  commands.add(stampOf(kind, 'Name'), { x: 300, y: 300 });
  const grid = (): Grid => {
    const { things } = editor.page();
    const table = things.find(isTable);
    if (table === undefined) throw new Error('no table');
    return gridOf(familyOf(things), table);
  };
  const names = new Map(
    grid().cells.flatMap((row, i) =>
      row.map((cell, j): [string, string] => [cell.id, `${String(i)}${String(j)}`]),
    ),
  );
  editor.edit((page) => ({
    ...page,
    things: page.things.map((thing) =>
      names.has(thing.id) ? { ...thing, text: richOf(names.get(thing.id) ?? '') } : thing,
    ),
  }));
  const cell = (name: string): Shape => {
    const found = grid()
      .cells.flat()
      .find((one) => plain(one.text) === name);
    if (found === undefined) throw new Error(`no cell ${name}`);
    return found;
  };
  return {
    editor,
    commands,
    grid,
    cell,
    choose: (...wanted: string[]) => {
      editor.select(wanted.map((name) => cell(name).id));
    },
    /** What the seen cells say, row by row. */
    texts: () =>
      grid().cells.map((row) =>
        row.flatMap((one) => (one.hidden ? [] : [plain(one.text) || '.'])).join(' '),
      ),
    widths: () => grid().cells[0]?.map(({ box }) => box.width),
    heights: () => grid().rows.map(({ box }) => box.height),
    size: () => [grid().table.box.width, grid().table.box.height],
  };
}

describe('rows and columns', () => {
  test('are put beside the chosen cell, and the table grows', () => {
    const { commands, choose, texts, size } = start();
    choose('11');
    commands.addLine('row', true);
    expect(texts()).toEqual(['00 01 02', '. . .', '10 11 12', '20 21 22']);
    choose('11');
    commands.addLine('row');
    commands.addLine('column');
    expect(texts()).toEqual(['00 01 . 02', '. . . .', '10 11 . 12', '. . . .', '20 21 . 22']);
    expect(size()).toEqual([240, 200]);
  });
  test('all that the choice reaches are taken away, and with the last one the table', () => {
    const { commands, choose, texts, size, editor } = start();
    choose('10', '21');
    commands.removeLines('row');
    expect(texts()).toEqual(['00 01 02']);
    choose('01');
    commands.removeLines('column');
    expect([texts(), size()]).toEqual([['00 02'], [120, 40]]);
    choose('02');
    commands.removeLines('row');
    expect(editor.page().things.map(({ kind }) => kind)).toEqual(['layer']);
  });
  test('go to another place with their sizes', () => {
    const { commands, choose, texts, widths, editor, cell } = start();
    editor.edit((page) =>
      placedAt(page, new Map([[cell('00').id, { x: 0, y: 0, width: 100, height: 40 }]])),
    );
    choose('00');
    commands.moveLines('column', 1);
    expect([texts()[0], widths()]).toEqual(['01 00 02', [60, 100, 60]]);
    commands.moveLines('row', 1);
    expect(texts()).toEqual(['11 10 12', '01 00 02', '21 20 22']);
    expect(commands.table()?.canMove('row', 1)).toBe(true);
    commands.moveLines('row', 1);
    expect(commands.table()?.canMove('row', 1)).toBe(false);
  });
  test('the number of the whole table', () => {
    const { commands, editor, grid, texts } = start();
    editor.select([grid().table.id]);
    commands.resizeTable('row', 4);
    commands.resizeTable('column', 2);
    expect(texts()).toEqual(['00 01', '10 11', '20 21', '. .']);
    commands.resizeTable('row', 1);
    expect(texts()).toEqual(['00 01']);
    expect(commands.table()).toMatchObject({ rows: 1, columns: 2, isPart: false });
  });
});

describe('merged cells', () => {
  test('one stands for all of them, and the texts come back', () => {
    const { commands, choose, texts, cell } = start();
    choose('00', '11');
    commands.mergeCells();
    expect(texts()).toEqual(['00 02', '12', '20 21 22']);
    expect(cell('00').box).toMatchObject({ width: 120, height: 80 });
    expect(commands.table()).toMatchObject({ canMerge: false, canSplit: true });
    commands.splitCells();
    expect(texts()).toEqual(['00 01 02', '10 11 12', '20 21 22']);
    expect(cell('00').box).toMatchObject({ width: 60, height: 40 });
  });
  test('a choice that reaches into one takes all of it', () => {
    const { commands, choose, texts } = start();
    choose('01', '12');
    commands.mergeCells();
    choose('00', '01');
    commands.mergeCells();
    expect(texts()).toEqual(['00', '', '20 21 22']);
  });
  test('grow and shrink with the rows and columns that go through them', () => {
    const { commands, choose, texts, cell } = start();
    choose('00', '11');
    commands.mergeCells();
    choose('12');
    commands.addLine('row', true);
    expect(texts()).toEqual(['00 02', '.', '12', '20 21 22']);
    expect(cell('00').box.height).toBe(120);
    choose('02');
    commands.removeLines('row');
    // The first row is gone, and the cell goes on from the next
    expect(texts()).toEqual(['00 .', '12', '20 21 22']);
    choose('21');
    commands.removeLines('column');
    expect(texts()).toEqual(['00 .', '12', '20 22']);
    expect(cell('00').box).toMatchObject({ width: 60, height: 80 });
  });
  test('no row goes through one', () => {
    const { commands, choose } = start();
    choose('10', '20');
    commands.mergeCells();
    choose('01');
    expect(commands.table()?.canMove('row', 1)).toBe(false);
    expect(commands.table()?.canMove('column', 1)).toBe(true);
  });
});

describe('sizes', () => {
  test('a cell pulled wider and higher takes its column and row along', () => {
    const { editor, cell, widths, heights, size } = start();
    const { x, y } = editor.scene().placed.get(cell('11').id)?.box ?? { x: 0, y: 0 };
    editor.edit((page) =>
      placedAt(page, new Map([[cell('11').id, { x, y, width: 90, height: 70 }]])),
    );
    expect([widths(), heights(), size()]).toEqual([
      [60, 90, 60],
      [40, 70, 40],
      [210, 150],
    ]);
    expect(cell('12').box.x).toBe(150);
  });
  test('the whole table shares its size out, and its title keeps its height', () => {
    const { editor, grid, widths, heights } = start(TITLED_TABLE);
    const { table } = grid();
    editor.edit((page) =>
      placedAt(page, new Map([[table.id, { ...table.box, width: 360, height: 270 }]])),
    );
    expect([widths(), heights()]).toEqual([
      [120, 120, 120],
      [80, 80, 80],
    ]);
  });
  test('a cell that is moved goes back to its place', () => {
    const { editor, cell, commands, grid } = start();
    const before = grid().table.box;
    editor.select([cell('11').id]);
    commands.nudge({ x: 10, y: 0 });
    expect(grid().table.box.x).toBe(before.x + 10);
    expect(cell('11').box).toMatchObject({ x: 60, y: 0 });
  });
});

describe('the keyboard', () => {
  test('arrows go from cell to cell, over a merged one', () => {
    const { commands, editor, cell, choose } = start();
    choose('10', '11');
    commands.mergeCells();
    choose('01');
    for (const [by, wanted] of [
      [{ x: 0, y: 1 }, '10'],
      [{ x: 1, y: 0 }, '12'],
      [{ x: 1, y: 0 }, '12'],
      [{ x: -1, y: 0 }, '10'],
      [{ x: 0, y: -1 }, '00'],
    ] as const) {
      expect(commands.stepInTable(by)).toBe(true);
      expect(editor.selection()).toEqual([cell(wanted).id]);
    }
    editor.select([]);
    expect(commands.stepInTable({ x: 1, y: 0 })).toBe(false);
  });
  test('Tab types on in the next cell, and after the last one in a new row', () => {
    const { commands, editor, cell, texts } = start();
    commands.typeNext(cell('02').id, 1);
    expect(editor.state().typing).toBe(cell('10').id);
    commands.typeNext(cell('10').id, -1);
    expect(editor.state().typing).toBe(cell('02').id);
    commands.typeNext(cell('22').id, 1);
    expect(texts()).toHaveLength(4);
    expect(editor.selection()).toEqual([editor.state().typing ?? '']);
  });
  test('Delete empties cells and leaves the table', () => {
    const { commands, choose, texts, editor, grid } = start();
    choose('00', '11');
    commands.remove();
    expect(texts()).toEqual(['. 01 02', '10 . 12', '20 21 22']);
    expect(editor.selection()).toHaveLength(2);
    commands.selectTable();
    expect(editor.selection()).toEqual([grid().table.id]);
    commands.remove();
    expect(editor.page().things).toHaveLength(1);
  });
  test('whole rows and columns are chosen', () => {
    const { commands, choose, editor, cell } = start();
    choose('11');
    commands.selectLines('row');
    expect(editor.selection()).toEqual(['10', '11', '12'].map((name) => cell(name).id));
    choose('11');
    commands.selectLines('column');
    expect(editor.selection()).toEqual(['01', '11', '21'].map((name) => cell(name).id));
  });
});

test('a copied cell brings its whole table, and layouts leave it alone', () => {
  const { commands, choose, editor } = start();
  choose('11');
  expect(commands.inLayout()).toBe(0);
  commands.duplicate();
  const tables = editor.page().things.filter(isTable);
  expect(tables).toHaveLength(2);
  expect(editor.selection()).toEqual([tables[1]?.id ?? '']);
});

test('what is said of the table is said of its cells', () => {
  const { editor, grid, cell } = start();
  const { id } = grid().table;
  editor.edit((page) => withTableLook(page, [id], { fill: '#ff0000' }));
  editor.edit((page) => withTableLook(page, [id], { strokeWidth: 3, stroke: '#00ff00' }));
  editor.edit((page) => withTableText(page, [id], { size: 20 }));
  expect(lookSeen(editor.page(), grid().table).fill).toBe('#ff0000');
  expect(lookSeen(editor.page(), cell('11')).stroke).toBe('#00ff00');
  expect(cell('11')).toMatchObject({ look: { strokeWidth: 3 }, textLook: { size: 20 } });
  editor.edit((page) => withTextLook(page, [cell('11').id], { size: 9 }));
  expect([cell('11').textLook.size, cell('12').textLook.size]).toEqual([9, 20]);
});

const withoutCell = (shape: Shape): Shape => ({ ...shape, kept: undefined });
test.each(['table', TITLED_TABLE, LANE_TABLE])('%s is the same after a file', async (kind) => {
  const { editor, commands, grid, choose } = start(kind);
  choose('00', '01');
  commands.mergeCells();
  const read = await readDrawio(writeDrawio(editor.diagram()));
  const things = read.pages[0]?.things ?? [];
  const table = things.find(isTable);
  const again = table === undefined ? undefined : gridOf(familyOf(things), table);
  const seen = ({ cells, rows, table: whole }: Grid) =>
    [whole, ...rows, ...cells.flat()].map(withoutCell);
  expect(again === undefined ? undefined : seen(again)).toEqual(seen(grid()));
});
