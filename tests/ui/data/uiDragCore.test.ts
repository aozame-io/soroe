/** Drag and drop without a framework (`@soroe/ui/drag`): what the pointer and the keys do to a page. */
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';

import { flush, setupDom, waitFor } from '../../dom';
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
const { dragArea } = await import('../../../packages/ui/drag/index');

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

describe('with the mouse', () => {
  test('the others make way, and the app hears of it once it is let go', async () => {
    const { moves, said } = draw(ONE);
    await point('down', [10, 5]);
    await point('move', [10, 8]); // a press that trembles is not a drag
    expect(own()).toBe(0);
    await point('move', [10, 35]);
    expect(seen('a')).toBe('2_3');
    expect(document.querySelector('[data-drag-preview]')?.textContent).toBe('1');
    expect(moves).toEqual([]);
    await point('up', [10, 35]);
    expect(moves).toEqual([
      { ids: ['1'], from: { list: 'a', index: 0 }, to: { list: 'a', index: 1 } },
    ]);
    expect(seen('a')).toBe('213');
    expect(said).toEqual(['1, 2 of 3']);
    expect(own()).toBe(0);
    expect(byId('1').getAttribute('style') ?? '').not.toContain('opacity: 0');
  });
  test('to another list, also an empty one, and beside all of them to the nearest', async () => {
    const { moves, said } = draw(TWO + listHtml('c', '400,0,100,200', []));
    await drag([10, 5], [210, 25]);
    expect([seen('a'), seen('b')]).toEqual(['23', '415']);
    await drag([10, 5], [410, 25]);
    expect(seen('c')).toBe('2');
    await drag([210, 5], [800, 900]);
    expect(seen('c')).toBe('24');
    expect(moves.map(({ to }) => to)).toEqual([
      { list: 'b', index: 1 },
      { list: 'c', index: 0 },
      { list: 'c', index: 1 },
    ]);
    expect(said).toEqual(['1, B, 2 of 3', '2, C, 1 of 1', '4, C, 2 of 2']);
  });
  test('Escape, a browser that takes the pointer, and a release outside of the window end it', async () => {
    const { moves } = draw(ONE);
    const start = async (): Promise<void> => {
      await point('down', [10, 5]);
      await point('move', [10, 55]);
      expect(seen('a')).toBe('23_');
    };
    await start();
    expect(press(document.body, 'x').defaultPrevented).toBe(false);
    expect(press(document.body, 'Escape').defaultPrevented).toBe(true);
    expect(own()).toBe(0);
    await start();
    await point('move', [10, 5], { id: 2 }); // another finger
    await point('up', [10, 5], { id: 2 });
    expect(seen('a')).toBe('23_');
    await point('cancel', [10, 5]);
    expect(own()).toBe(0);
    await start();
    await point('move', [10, 55], { buttons: 0 });
    expect(own()).toBe(0);
    await point('up', [10, 55]);
    expect(moves).toEqual([]);
    expect(seen('a')).toBe('123');
  });
  test('where it came from nothing changes, and the click after a drag means nothing', async () => {
    const { moves } = draw(ONE);
    let clicks = 0;
    byId('1').addEventListener('click', () => {
      clicks += 1;
    });
    await point('down', [10, 5]);
    await point('move', [10, 35]);
    await point('move', [10, 5]);
    const up = point('up', [10, 5]);
    byId('1').click();
    await up;
    expect([moves, clicks]).toEqual([[], 0]);
    byId('1').click();
    expect(clicks).toBe(1);
  });
  test('only the first button, and not what is pressed for itself', async () => {
    const { root } = draw(ONE);
    byId('1').innerHTML = '<button data-at="0,0,30,20">Open</button>';
    await point('down', [10, 5]);
    await point('move', [10, 55]);
    expect(own()).toBe(0);
    await point('up', [10, 55]);
    await point('down', [50, 25], { button: 2 });
    await point('move', [50, 55]);
    expect(own()).toBe(0);
    await point('down', [50, 25], {}, root);
    await point('move', [50, 55]);
    expect(own()).toBe(0);
  });
  test('with a handle, only by that, and a locked one stays', async () => {
    const { moves, area } = draw(ONE);
    byId('1').innerHTML = 'Milk <b data-drag-handle data-at="0,0,10,20"></b>';
    byId('2').dataset['dragLocked'] = '';
    await drag([50, 5], [50, 55]);
    await drag([5, 25], [5, 55]);
    expect(moves).toEqual([]);
    expect(area.move('2', 'next')).toBe(false);
    await drag([5, 5], [5, 55]);
    expect(moves.length).toBe(1);
  });
  test('a list in rows makes way to the sides, and from right to left the other way around', async () => {
    const rows = listHtml('a', '0,0,200,20', ['1', '2', '3'], 'style="display:flex"');
    const { root, moves } = draw(rows);
    await drag([10, 5], [90, 5]);
    expect(seen('a')).toBe('213');
    await point('down', [110, 5]);
    await point('move', [5, 5]);
    expect(seen('a')).toBe('_21');
    await point('move', [10, 6]); // over its own room: nothing jumps
    expect(seen('a')).toBe('_21');
    await point('up', [10, 6]);
    expect(moves.at(-1)?.to.index).toBe(0);
    root.style.direction = 'rtl';
    byId('a').style.direction = 'rtl';
    expect(press(byId('3'), 'ArrowLeft').defaultPrevented).toBe(true);
    expect(seen('a')).toBe('231');
  });
  test('the selected ones go together, in their order on the page', async () => {
    const { moves, said, root } = draw(TWO, { selected: ['4', '1'] });
    await point('down', [210, 5]);
    await point('move', [210, 35]);
    expect(root.querySelector('[data-drag-count="2"]')).not.toBeNull();
    await point('up', [210, 35]);
    expect(moves[0]?.ids).toEqual(['1', '4']);
    expect([seen('a'), seen('b')]).toEqual(['23', '514']);
    expect(said).toEqual(['2 items, B, 2 of 3']);
    await drag([10, 5], [10, 35]); // one that is not selected goes alone
    expect(moves[1]?.ids).toEqual(['2']);
  });
});

describe('with a finger', () => {
  const finger = { type: 'touch' };
  const touch = (kind: 'touchmove' | 'contextmenu'): boolean => {
    const event = new Event(kind, { bubbles: true, cancelable: true });
    byId('1').dispatchEvent(event);
    return event.defaultPrevented;
  };
  test('a swipe scrolls, and a finger that rests lifts', async () => {
    const { moves } = draw(ONE);
    await point('down', [10, 5], finger);
    await point('move', [10, 35], finger);
    await flush(420);
    expect([own(), touch('touchmove')]).toEqual([0, false]);
    await point('up', [10, 35], finger);
    await point('down', [10, 5], finger);
    await flush(420);
    expect(seen('a')).toBe('_23'); // before it moves: the user feels that it is lifted
    expect([touch('touchmove'), touch('contextmenu')]).toEqual([true, true]);
    await point('move', [10, 35], finger);
    await point('up', [10, 35], finger);
    expect(moves.length).toBe(1);
    expect(touch('touchmove')).toBe(false);
  });
  test('a handle lifts at once', async () => {
    const { moves } = draw(ONE);
    byId('1').innerHTML = '<b data-drag-handle data-at="0,0,10,20"></b>';
    await point('down', [5, 5], finger);
    await point('move', [5, 35], finger);
    await point('up', [5, 35], finger);
    expect(moves.length).toBe(1);
  });
});

describe('with the keys', () => {
  test('one step, to an end, and to the list beside', async () => {
    const { moves, said } = draw(TWO);
    byId('1').focus();
    const keys = ['ArrowDown', 'End', 'ArrowDown', 'ArrowRight', 'Home', 'ArrowLeft', 'ArrowLeft'];
    // oxlint-disable-next-line no-restricted-syntax -- one after the other, as a hand does
    for (const key of keys) {
      press(byId('1'), key);
      // oxlint-disable-next-line no-await-in-loop -- as above
      await flush(1);
    }
    expect(moves.map(({ to }) => `${to.list}${to.index}`)).toEqual(['a1', 'a2', 'b2', 'b0', 'a0']);
    expect(said.at(-1)).toBe('1, A, 1 of 3');
    await waitFor(() => document.activeElement === byId('1'));
  });
  test('leaves other keys, shortcuts, and what is in an item alone', () => {
    const { moves } = draw(ONE);
    byId('1').innerHTML = '<input>';
    const input = byId('1').firstElementChild ?? byId('1');
    expect(press(input, 'ArrowDown').defaultPrevented).toBe(false);
    expect(press(byId('2'), 'a').defaultPrevented).toBe(false);
    expect(press(byId('2'), 'ArrowDown', { altKey: true }).defaultPrevented).toBe(false);
    expect(press(byId('a'), 'ArrowDown').defaultPrevented).toBe(false);
    expect(moves).toEqual([]);
  });
  test('between rows of rows, up and down lead to the list beside', () => {
    const row = (id: string, top: number, items: string[]): string =>
      listHtml(id, `0,${top},200,20`, items, 'style="display:flex"');
    const { moves } = draw(row('a', 0, ['1', '2']) + row('b', 50, ['3']));
    press(byId('1'), 'ArrowRight');
    press(byId('1'), 'ArrowDown');
    expect(moves.map(({ to }) => `${to.list}${to.index}`)).toEqual(['a1', 'b1']);
  });
  test('keys that come before the app has drawn go on from the last one', async () => {
    const { moves } = draw(ONE, { onMove: (move) => void moves.push(move) });
    press(byId('1'), 'ArrowDown');
    press(byId('1'), 'ArrowDown');
    press(byId('1'), 'ArrowDown');
    expect(moves.map(({ to }) => to.index)).toEqual([1, 2]);
    await flush(450); // it draws nothing: the move was refused
    press(byId('1'), 'ArrowDown');
    expect(moves.at(-1)?.to.index).toBe(1);
  });
  test('on a canvas they push it, and Shift does by one', () => {
    const { drops } = draw(
      '<div data-drop-place="board" data-drag-label="Board" data-at="100,100,400,400"><p data-drag-item="n" tabindex="0" data-at="105,150,40,20">Note</p></div>',
    );
    press(byId('n'), 'ArrowRight');
    press(byId('n'), 'ArrowDown', { shiftKey: true });
    press(byId('n'), 'ArrowLeft');
    expect(drops.map(({ at }) => at)).toEqual([
      { x: 15, y: 50 },
      { x: 5, y: 51 },
      { x: 0, y: 50 },
    ]);
  });
  test('the focus goes to the one beside when the item is gone', async () => {
    const bin = '<div data-drop-place="bin" data-drag-label="Bin"></div>';
    const { area } = draw(ONE + bin, { onDrop: ({ ids: [id = ''] }) => byId(id).remove() });
    byId('2').focus();
    area.move('2', { to: 'bin' });
    await waitFor(() => document.activeElement === byId('3'));
    area.move('3', { to: 'bin' });
    await waitFor(() => document.activeElement === byId('1'));
  });
});

test('the choices are those of a menu, and `move` takes them', () => {
  const { area, moves } = draw(TWO);
  expect(area.choices('1')).toEqual({
    previous: false,
    next: true,
    inRows: false,
    others: [{ id: 'b', label: 'B' }],
  });
  expect(area.choices('gone')).toEqual({ previous: false, next: false, inRows: false, others: [] });
  expect(area.move('1', { to: 'b' })).toBe(true);
  expect(area.move('1', { to: 'nowhere' })).toBe(false);
  expect(area.move('gone', 'next')).toBe(false);
  expect(moves.map(({ to }) => to)).toEqual([{ list: 'b', index: 0 }]);
});

test('says it itself where nobody else does, and stops with the area', async () => {
  const { area, moves, root } = draw(ONE, { say: undefined });
  area.move('1', 'last');
  expect(document.querySelector('[role="status"]')?.textContent).toBe('1, 3 of 3');
  area.move('1', 'first');
  expect(document.querySelectorAll('[role="status"]').length).toBe(1);
  await point('down', [10, 5]);
  await point('move', [10, 35]);
  area.stop();
  expect(own()).toBe(0);
  expect(root.dataset['dragArea']).toBeUndefined();
  await drag([10, 5], [10, 55]);
  press(byId('1'), 'ArrowDown');
  expect(moves.length).toBe(2);
});
