/** Drag and drop without a framework (`@soroe/ui/drag`): where a drag can go, and how that shows. */
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';

import { setupDom, waitFor } from '../../dom';
import {
  areaWith,
  byId,
  drag,
  layOut,
  listHtml,
  point,
  press,
  seen,
  type Told,
} from '../../dragPage';

setupDom();
const { dragArea, dragHandle, dragItem, dragList, dropPlace } =
  await import('../../../packages/ui/drag/index');

let told: Told | undefined;
let undo = (): void => undefined;
beforeEach(() => {
  undo = layOut();
});
afterEach(() => {
  told?.area.stop();
  document.body.replaceChildren();
  undo();
});
const draw = (html: string, options: Parameters<typeof areaWith>[2] = {}): Told => {
  told = areaWith(dragArea, html, options);
  return told;
};
const ONE = listHtml('a', '0,0,100,200', ['1', '2', '3']);
const TWO = ONE + listHtml('b', '200,0,100,200', ['4', '5']);
const own = (): number => document.querySelectorAll('[data-drag-own]').length;

test('the marks are plain attributes, for any framework', () => {
  expect(dragList('todo', 'To do')).toEqual({
    'data-drag-list': 'todo',
    'data-drag-label': 'To do',
    'data-drag-group': undefined,
  });
  expect(dragItem('x', { title: 'Milk', locked: true })).toEqual({
    'data-drag-item': 'x',
    'data-drag-title': 'Milk',
    'data-drag-locked': '',
  });
  expect(dragHandle('Milk')).toEqual({ 'data-drag-handle': '', 'data-drag-title': 'Milk' });
  expect(dropPlace('bin', 'Bin')).toEqual({ 'data-drop-place': 'bin', 'data-drag-label': 'Bin' });
});

test('while it is dragged the browser selects no text and drags no picture, and it may again after', async () => {
  draw(ONE);
  const isKept = (kind: string): boolean =>
    !byId('2').dispatchEvent(new Event(kind, { bubbles: true, cancelable: true }));
  await point('down', [10, 5]);
  await point('move', [10, 45]);
  expect([isKept('selectstart'), isKept('dragstart')]).toEqual([true, true]);
  await point('up', [10, 45]);
  expect([isKept('selectstart'), isKept('dragstart')]).toEqual([false, false]);
});

test('a grid that has one column left, as on a phone, still takes all four arrows', () => {
  const grid = 'style="display: grid; grid-template-columns: 100px"';
  const { area } = draw(listHtml('a', '0,0,100,200', ['1', '2', '3'], grid));
  const orders = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].map((key) => {
    press(byId('1'), key);
    return seen('a');
  });
  expect(orders).toEqual(['213', '231', '213', '123']);
  // A list beside it is where the arrows across lead, as from any other column
  area.stop();
  document.body.replaceChildren();
  draw(listHtml('a', '0,0,100,200', ['1', '2'], grid) + listHtml('b', '200,0,100,200', ['3']));
  press(byId('1'), 'ArrowRight');
  expect([seen('a'), seen('b')]).toEqual(['2', '13']);
});

test('from right to left, the arrow to the left goes on in such a grid', () => {
  const { root } = draw(
    listHtml('a', '0,0,100,200', ['1', '2', '3'], 'style="display: grid; direction: rtl"'),
  );
  root.style.direction = 'rtl';
  const orders = ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].map((key) => {
    press(byId('1'), key);
    return seen('a');
  });
  expect(orders).toEqual(['213', '123', '213', '123']);
});

describe('places and what is refused', () => {
  const BIN = '<div data-drop-place="bin" data-drag-label="Bin" data-at="400,0,100,100"></div>';
  test('let go where it rests, it goes where the marks say, whatever has glided there', async () => {
    const { drops, moves } = draw(ONE + BIN);
    await point('down', [10, 5]);
    await point('move', [450, 50]);
    byId('bin').dataset['at'] = '600,0,100,100';
    expect(byId('bin').dataset['dragOver']).toBe('');
    await point('up', [450, 50]);
    expect([drops.map(({ onto }) => onto), moves]).toEqual([['bin'], []]);
    // After scrolling the pointer is over something else, as the user has asked for
    byId('bin').dataset['at'] = '400,0,100,100';
    await point('down', [10, 5]);
    await point('move', [450, 50]);
    byId('bin').dataset['at'] = '600,0,100,100';
    byId('bin').dispatchEvent(new Event('scroll'));
    await point('up', [450, 50]);
    expect(drops).toHaveLength(1);
  });
  test('a place takes it, and says where in it', async () => {
    const { drops, said, moves } = draw(ONE + BIN);
    await point('down', [10, 5]);
    await point('move', [450, 50]);
    expect(byId('bin').dataset['dragOver']).toBe('');
    expect(seen('a')).toBe('_23');
    await point('up', [450, 50]);
    expect(drops).toEqual([
      { ids: ['1'], from: { list: 'a', index: 0 }, onto: 'bin', at: { x: 40, y: 45 } },
    ]);
    expect([moves, said]).toEqual([[], ['1, Bin']]);
    expect(byId('bin').dataset['dragOver']).toBeUndefined();
    await waitFor(() => own() === 0); // the app has drawn nothing: it goes back
  });
  test('what does not take it says so, and it goes back', async () => {
    const { drops, moves, root } = draw(TWO + BIN, { canDrop: (_ids, to) => to === 'a' });
    await point('down', [10, 5]);
    // oxlint-disable-next-line no-restricted-syntax -- one place after the other
    for (const at of [
      [450, 50],
      [210, 150],
    ] as const) {
      // oxlint-disable-next-line no-await-in-loop -- as above
      await point('move', at);
      expect(root.querySelectorAll('[data-drag-refused]').length).toBe(2);
      expect(seen('a')).toBe('_23');
    }
    await point('up', [210, 150]);
    expect([drops, moves]).toEqual([[], []]);
    expect(root.querySelector('[data-drag-refused]')).toBeNull();
  });
  test('without `onDrop` a place is nothing', async () => {
    const { area, moves } = draw(ONE + BIN, { onDrop: undefined });
    expect(area.choices('1').others).toEqual([]);
    await drag([10, 5], [450, 90]);
    expect(moves.length).toBe(1); // the list is the nearest
  });
  test('from a palette, which is in no list, a new one comes to a list or a place', async () => {
    const palette = '<p data-drag-item="new" data-at="600,0,50,20">New</p>';
    const { moves, drops, root } = draw(ONE + BIN + palette, { onMove: (m) => void moves.push(m) });
    await point('down', [610, 5]);
    await point('move', [700, 300]);
    expect(root.querySelector('[data-drag-line]')).toBeNull();
    await point('move', [10, 25]);
    expect(byId('2').dataset['dragLine']).toBe('top');
    expect(byId('new').style.position).toBe('');
    await point('up', [10, 25]);
    expect(moves).toEqual([{ ids: ['new'], from: undefined, to: { list: 'a', index: 1 } }]);
    await waitFor(() => own() === 0);
    await drag([610, 5], [450, 50]);
    expect(drops[0]?.onto).toBe('bin');
  });
  test('lists of another group are not for it, and nothing goes into itself', async () => {
    const inner = listHtml('in', '0,0,100,20', ['x'], 'data-drag-group="cards"');
    const { area } = draw(ONE + listHtml('b', '200,0,100,200', ['4'], 'data-drag-group="cards"'));
    expect(area.choices('1').others).toEqual([]);
    byId('1').innerHTML = inner;
    expect(area.choices('x').others).toEqual([{ id: 'b', label: 'B' }]);
    delete byId('in').dataset['dragGroup'];
    expect(area.choices('1').others).toEqual([]);
    expect(area.choices('x').others).toEqual([{ id: 'a', label: 'A' }]);
  });
  test('a place in an item takes what is over its middle, and beside that the item is passed', async () => {
    const { drops, moves } = draw(ONE);
    byId('2').dataset['dropPlace'] = 'folder';
    byId('2').dataset['dragLabel'] = 'Folder';
    await point('down', [10, 45]);
    await point('move', [10, 30]);
    expect(byId('2').dataset['dragOver']).toBe('');
    await point('move', [10, 21]);
    expect(byId('2').dataset['dragOver']).toBeUndefined();
    expect(seen('a')).toBe('1_2');
    await point('up', [10, 21]);
    expect([drops.length, moves.length]).toEqual([0, 1]);
  });
});

describe('with a line', () => {
  test('nothing moves before it is let go', async () => {
    const { moves } = draw(ONE, { look: 'line' });
    await point('down', [10, 5]);
    await point('move', [10, 35]);
    expect(own()).toBe(0);
    expect(byId('3').dataset['dragLine']).toBe('top');
    await point('move', [10, 90]);
    expect(byId('3').dataset['dragLine']).toBe('bottom');
    await point('up', [10, 90]);
    expect(moves[0]?.to.index).toBe(2);
    expect(document.querySelector('[data-drag-line]')).toBeNull();
  });
  test('an empty list has it in itself', async () => {
    draw(ONE + listHtml('c', '200,0,100,200', []), { look: 'line' });
    await point('down', [10, 5]);
    await point('move', [210, 35]);
    expect(byId('c').dataset['dragLine']).toBe('into');
    press(document.body, 'Escape');
  });
  test('a table has always the line, and its title at the pointer', async () => {
    const row = (id: string): string =>
      `<tr data-drag-item="${id}" data-drag-title="Row ${id}"><td>${id}</td></tr>`;
    const { moves } = draw(
      `<table><tbody data-drag-list="t" data-drag-label="T" data-at="0,0,100,60" style="display:table">${['1', '2', '3'].map(row).join('')}</tbody></table>`,
    );
    await point('down', [10, 5]);
    await point('move', [10, 35]);
    expect(document.querySelector('[data-drag-chip]')?.textContent).toBe('Row 1');
    expect(document.querySelector('[data-drag-room]')).toBeNull();
    expect(byId('1').style.position).toBe('');
    await point('up', [10, 35]);
    expect(moves[0]?.to).toEqual({ list: 't', index: 1 });
  });
});
