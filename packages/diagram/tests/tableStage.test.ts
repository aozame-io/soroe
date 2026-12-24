/** Tables in the editor on the page: the pointer, the keyboard, the buttons, and how they are drawn. */
import { afterEach, beforeAll, describe, expect, test } from 'bun:test';

import { setupDom } from '../../../tests/dom';
import { all, one } from '../../../tests/stage';
import { readDrawio } from '../src/file/read';
import { plain, type Diagram } from '../src/model';
import { familyOf } from '../src/shapes/place';
import { gridOf } from '../src/shapes/tables';
import {
  canvas,
  clear,
  click,
  drag,
  key,
  open,
  press,
  shape,
  thing,
  thingsOf,
  type,
  type Opened,
  inked,
} from './editorStage';
import { cells, fileOf, vertex } from './samples';

setupDom();
afterEach(clear);
const inside = (cell: string, parent: string): string =>
  cell.replace('parent="1"', `parent="${parent}"`);
const NEW = 'childLayout=tableLayout;collapsible=0;tableRender=collapsed;';
const OLD = 'childLayout=tableLayout;collapsible=0;';
type Look = { table?: string; row?: string; cells?: Readonly<Record<string, string>> };
/** Two rows of three cells, 60 wide and 40 high, from 100 / 100. The cell `01` is the second of the first row. */
const tableOf = ({ table = `startSize=0;${NEW}`, row = '', cells: own = {} }: Look = {}): string =>
  [
    vertex('t', 'Name', `shape=table;${table}`, 'x="100" y="100" width="180" height="80"'),
    ...[0, 1].flatMap((i) => {
      const style = `shape=tableRow;horizontal=0;startSize=0;strokeColor=inherit;collapsible=0;dropTarget=0;${row}`;
      const place = `y="${String(i * 40)}" width="180" height="40"`;
      return inside(vertex(`r${String(i)}`, '', style, place), 't');
    }),
    ...['00', '01', '02', '10', '11', '12'].map((id) => {
      const style = `shape=partialRectangle;strokeColor=inherit;fillColor=none;${own[id] ?? ''}`;
      const place = `x="${String(Number(id[1]) * 60)}" width="60" height="40"`;
      return inside(vertex(id, id, style, place), `r${id[0] ?? ''}`);
    }),
  ].join('');
const fileWith = (look?: Look): Promise<Diagram> => readDrawio(fileOf(cells(tableOf(look))));
let diagram: Diagram;
beforeAll(async () => {
  diagram = await fileWith();
});
const chosen = (): string => one('aside[aria-label="Format"]').textContent;
/** What the seen cells say, from row to row. */
const texts = (now: Diagram): string[] =>
  gridOf(familyOf(thingsOf(now)), shape(now, 't'))
    .cells.flat()
    .flatMap((cell) => (cell.hidden ? [] : [plain(cell.text)]));
const opened = (): Promise<Opened> => open({ defaultDiagram: diagram });

describe('the pointer', () => {
  test('takes the table first, then a cell, and with Shift all cells up to another', async () => {
    const { now } = await opened();
    await press(thing('00'), 130, 120);
    expect(chosen()).toContain('Rows');
    await press(thing('00'), 130, 120);
    await press(thing('11'), 190, 160, { shiftKey: true });
    await click('Merge the cells');
    expect(texts(now())).toEqual(['00', '02', '12']);
    expect(shape(now(), '00').box).toMatchObject({ width: 120, height: 80 });
    await click('Split the merged cells');
    expect(texts(now())).toHaveLength(6);
  });
  test('moves the whole table by one of its cells', async () => {
    const { now } = await opened();
    await press(thing('00'), 130, 120);
    await press(thing('00'), 130, 120);
    await drag(thing('00'), [
      [130, 120],
      [160, 150],
      [230, 220],
    ]);
    expect(shape(now(), 't').box).toMatchObject({ x: 200, y: 200, width: 180, height: 80 });
    expect(shape(now(), '00').box).toMatchObject({ x: 0, y: 0 });
  });
  test('pulls a column wider at the edge of a cell', async () => {
    const { now } = await opened();
    await press(thing('00'), 130, 120);
    await press(thing('00'), 130, 120);
    await drag(one('[data-handle="e"]'), [
      [160, 120],
      [170, 120],
      [200, 120],
    ]);
    expect(shape(now(), '10').box.width).toBe(100);
    expect(shape(now(), '11').box.x).toBe(100);
    expect(shape(now(), 't').box.width).toBe(220);
  });
});

describe('the keyboard', () => {
  test('types from cell to cell with Tab', async () => {
    const { now } = await opened();
    await press(thing('01'), 190, 120);
    await press(thing('01'), 190, 120);
    await key('Enter');
    await type('First');
    await key('Tab');
    await type('Second');
    await key('Tab', { shiftKey: true });
    await key('Escape');
    expect(texts(now())).toEqual(['00', 'First', 'Second', '10', '11', '12']);
  });
  test('goes with the arrows and moves nothing', async () => {
    const { now, edits } = await opened();
    await press(thing('00'), 130, 120);
    await press(thing('00'), 130, 120);
    canvas().focus();
    await key('ArrowRight');
    await key('ArrowDown');
    expect(edits()).toBe(0);
    await key('Delete');
    expect(texts(now())).toEqual(['00', '01', '02', '10', '', '12']);
  });
});

test('the numbers of the whole table, and rows and columns by the buttons', async () => {
  const { now } = await opened();
  await press(thing('00'), 130, 120);
  const rows = all('aside label').find((el) => el.textContent.startsWith('Rows'));
  const field = rows?.querySelector('input');
  if (field === null || field === undefined) throw new Error('no field');
  field.value = '3';
  field.dispatchEvent(new Event('input', { bubbles: true }));
  field.dispatchEvent(new Event('change', { bubbles: true }));
  await press(thing('02'), 250, 120);
  expect(texts(now())).toHaveLength(9);
  await click('Move the column left');
  expect(texts(now()).slice(0, 3)).toEqual(['00', '02', '01']);
  await click('Add a column on the right');
  await click('Delete the row');
  await click('Select the whole table');
  expect(chosen()).toContain('Columns');
  expect(texts(now())).toHaveLength(8);
});

test('every button for rows and columns does what it says', async () => {
  const { now } = await opened();
  await press(thing('11'), 190, 160);
  await press(thing('11'), 190, 160);
  const steps: [string, string][] = [
    ['Move the row up', '10 11 12 00 01 02'],
    ['Move the row down', '00 01 02 10 11 12'],
    ['Move the column right', '00 02 01 10 12 11'],
    ['Move the column left', '00 01 02 10 11 12'],
    ['Delete the column', '00 02 10 12'],
  ];
  for (const [name, wanted] of steps) {
    // eslint-disable-next-line no-await-in-loop -- one after the other, as a person presses them
    await click(name);
    expect(texts(now()).join(' ')).toBe(wanted);
  }
  await press(thing('00'), 130, 120);
  await click('Select the column');
  await key('Delete');
  expect(texts(now())).toEqual(['', '02', '', '12']);
  await click('Add a column on the left');
  await click('Select the row');
  await click('Add a row above');
  await click('Add a row below');
  expect(texts(now())).toHaveLength(12);
});

describe('the lines', () => {
  /** The lines that are drawn: where from and to on the sheet, and their color. */
  const lines = (): string[] =>
    ['00', '01', '02', '10', '11', '12'].flatMap((id) => {
      const [row = 0, column = 0] = Array.from(id, Number);
      return Array.from(thing(id).querySelectorAll('path[fill="none"][stroke]'), (el) => {
        const [x1 = 0, y1 = 0, x2 = 0, y2 = 0] = Array.from(
          (el.getAttribute('d') ?? '').matchAll(/[\d.]+/gu),
          Number,
        );
        const [x, y] = [column * 60, row * 40];
        return `${String(x + x1)},${String(y + y1)} ${String(x + x2)},${String(y + y2)} ${inked(el, 'stroke') ?? ''}`;
      });
    });
  const linesOf = async (look?: Look): Promise<string[]> => {
    await open({ diagram: await fileWith(look) });
    return lines();
  };
  test('each one is drawn once', async () => {
    const drawn = await linesOf();
    // Three levels of three, and four of two
    expect(drawn).toHaveLength(17);
    expect(new Set(drawn).size).toBe(17);
  });
  test('one side that is left out leaves out the line, and a color of a cell goes all around it', async () => {
    const drawn = await linesOf({ cells: { '01': 'left=0;', '12': 'strokeColor=#ff0000;' } });
    expect(drawn).toHaveLength(16);
    expect(drawn.filter((line) => line.includes('60,0 60,40'))).toEqual([]);
    expect(drawn.filter((line) => line.endsWith('#ff0000'))).toHaveLength(4);
  });
  test('without lines between rows only those of the columns and around are left', async () => {
    expect(await linesOf({ table: `startSize=0;rowLines=0;${NEW}` })).toHaveLength(14);
  });
  test('an older table draws its edge itself', async () => {
    expect(await linesOf({ table: `startSize=0;${OLD}` })).toHaveLength(7);
    expect(thing('t').querySelectorAll('path[stroke]')).toHaveLength(1);
    clear();
    // Its cells add lines where it has none
    const table = `startSize=0;columnLines=0;${OLD}`;
    const none = 'top=0;left=0;right=0;bottom=0;';
    const ids = ['00', '01', '02', '10', '11', '12'];
    const own = Object.fromEntries(ids.map((id) => [id, id === '01' ? 'top=0;bottom=0;' : none]));
    expect(await linesOf({ table, cells: own })).toHaveLength(5);
  });
  test('a title is a part of the table, and takes the presses', async () => {
    await linesOf({ table: `startSize=30;fillColor=#ffeeaa;swimlaneFillColor=#eeffee;${NEW}` });
    const fills = Array.from(thing('t').querySelectorAll('path'), (el) => inked(el, 'fill'));
    expect(fills).toEqual(['#eeffee', '#ffeeaa', 'none']);
  });
});

test('a cell without a table is drawn with the sides that it has', async () => {
  const style = 'shape=partialRectangle;top=0;left=0;fillColor=#ffffff;strokeColor=#0000ff;';
  await open({
    diagram: await readDrawio(
      fileOf(cells(vertex('p', '', style, 'x="0" y="0" width="60" height="40"'))),
    ),
  });
  expect(thing('p').querySelectorAll('path[stroke^="light-dark(#0000ff,"]')).toHaveLength(2);
});

test('a lane in a table that has no title is a cell like the others', async () => {
  const lane = 'shape=swimlane;startSize=0;collapsible=0;';
  await open({ diagram: await fileWith({ cells: { '00': lane, '01': lane } }) });
  const height = (id: string) => thing(id).querySelector('text')?.getAttribute('y');
  expect(height('00')).toBe(height('10') ?? 'none');
  await press(thing('00'), 130, 130);
  await press(thing('00'), 130, 130);
  await key('Delete');
  expect(chosen()).toContain('Table');
});
