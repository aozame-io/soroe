/** A large table to look at: what is drawn of it, the keys, choosing and copying. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import type { SheetViewProps } from '../../../packages/ui/jsx/index';
import { drawnOf, heldOf, spanOf, tracksOf } from '../../../packages/ui/jsx/lib/sheetTracks';
import { flush, setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { placeForKey, scrolledTo } = await import('../../../packages/ui/jsx/lib/sheetNav');

afterEach(clear);

describe('where the rows are', () => {
  test('of one height, and each of its own', () => {
    const even = tracksOf(1000, 20);
    expect([even.total, even.start(3), even.find(65), even.find(-5), even.find(1e9)]).toEqual([
      20_000, 60, 3, 0, 999,
    ]);
    // The second one is hidden: nothing is ever in it
    const own = tracksOf(4, (i) => [10, 0, 30, Number.NaN][i] ?? 0);
    expect([own.total, own.size(2), own.find(9), own.find(10), own.find(39)]).toEqual([
      40, 30, 0, 2, 2,
    ]);
    expect([tracksOf(0, 20).find(5), tracksOf(0, () => 1).total]).toEqual([0, 0]);
  });
  test('those in sight are drawn, and some around them', () => {
    const tracks = tracksOf(1000, 20);
    expect(spanOf(tracks, 200, 300, 2)).toEqual([8, 18]);
    expect(spanOf(tracks, 0, 100, 2)).toEqual([0, 8]);
    // Still scrolled past the new end of fewer rows
    expect(spanOf(tracksOf(5, 20), 5000, 5100, 2)).toEqual([0, 5]);
  });
  test('a merge that begins before them is drawn from its beginning', () => {
    const merges = [
      { row: 1, column: 0, rows: 50, columns: 2 },
      { row: 0, column: 8, rows: 2, columns: 1 },
    ];
    const none = { rows: 0, columns: 0 };
    const tracks = { rows: tracksOf(100, 20), columns: tracksOf(9, 20) };
    const { near, rest } = drawnOf(merges, tracks, { rows: [30, 33], columns: [1, 4] }, none);
    expect([near.length, rest.rows, rest.columns]).toEqual([1, [1, 30, 31, 32], [0, 1, 2, 3]]);
  });
  test('of a million that a filter hides, only the others are drawn, and merges that reach into them', () => {
    const many = 1_000_000;
    const rows = tracksOf(many, (i) => (i % 30_000 === 0 ? 20 : 0));
    const columns = tracksOf(16_384, (i) => (i === 1 || i === 16_383 ? 100 : 0));
    const merges = [
      { row: 29_999, column: 1, rows: 2, columns: 1 },
      // All of it is hidden
      { row: 5, column: 1, rows: 90, columns: 1 },
    ];
    const spans = { rows: spanOf(rows, 0, 700, 6), columns: spanOf(columns, 0, 700, 2) };
    const { near, held, rest } = drawnOf(merges, { rows, columns }, spans, {
      rows: 40_000,
      columns: 1,
    });
    expect(near).toEqual(merges.slice(0, 1));
    expect(held).toEqual({ rows: [0, 29_999, 30_000], columns: [] });
    expect([rest.rows.length, rest.rows[0], rest.columns]).toEqual([32, 60_000, [1, 16_383]]);
  });
  test('what would take more than half of the room does not stay', () => {
    const tracks = tracksOf(10, 20);
    expect([
      heldOf(tracks, 2, 100),
      heldOf(tracks, 3, 100),
      heldOf(tracks, undefined, 100),
    ]).toEqual([2, 0, 0]);
  });
  test('scrolls no further than needed', () => {
    expect(scrolledTo(100, 50, { start: 110, end: 130 })).toBe(100);
    expect(scrolledTo(100, 50, { start: 80, end: 100 })).toBe(80);
    expect(scrolledTo(100, 50, { start: 150, end: 170 })).toBe(120);
    expect(scrolledTo(100, 50, { start: 90, end: 170 })).toBe(90);
  });
});

describe('the keys', () => {
  const sheet = {
    rows: tracksOf(20, (i) => (i === 2 ? 0 : 10)),
    columns: tracksOf(5, (i) => (i === 0 || i === 4 ? 0 : 50)),
    merges: [{ row: 4, column: 1, rows: 3, columns: 2 }],
  };
  const go = (key: string, row: number, column: number, more: object = {}, rtl = false) => {
    const e = { key, ctrlKey: false, metaKey: false, altKey: false, ...more };
    const to = placeForKey(e, { row, column }, sheet, { page: 50, rtl });
    return to === undefined ? undefined : [to.row, to.column];
  };
  test('pass what is hidden, and stop at the ends', () => {
    expect(go('ArrowDown', 1, 1)).toEqual([3, 1]);
    expect(go('ArrowUp', 3, 1)).toEqual([1, 1]);
    expect(go('ArrowUp', 0, 1)).toEqual([-1, 1]);
    expect(go('ArrowUp', -1, 1)).toEqual([-1, 1]);
    expect(go('ArrowLeft', 0, 1)).toEqual([0, 1]);
    expect(go('ArrowRight', 0, 3)).toEqual([0, 3]);
    expect(go('ArrowDown', 19, 1)).toEqual([19, 1]);
  });
  test('go over merged cells in one step', () => {
    expect(go('ArrowDown', 3, 2)).toEqual([4, 1]);
    expect(go('ArrowDown', 4, 1)).toEqual([7, 1]);
    expect(go('ArrowRight', 4, 1)).toEqual([4, 3]);
    expect(go('ArrowLeft', 5, 3)).toEqual([4, 1]);
  });
  test('go to the ends, by pages, and the other way round from right to left', () => {
    expect(go('Home', 9, 3)).toEqual([9, 1]);
    expect(go('End', 9, 1)).toEqual([9, 3]);
    expect(go('Home', 9, 3, { ctrlKey: true })).toEqual([0, 1]);
    expect(go('End', 9, 1, { metaKey: true })).toEqual([19, 3]);
    expect(go('ArrowDown', 9, 1, { ctrlKey: true })).toEqual([19, 1]);
    expect(go('ArrowUp', 9, 1, { ctrlKey: true })).toEqual([0, 1]);
    expect(go('PageDown', 9, 1)).toEqual([14, 1]);
    expect(go('PageUp', 3, 1)).toEqual([0, 1]);
    expect(go('ArrowLeft', 0, 1, {}, true)).toEqual([0, 2]);
    expect([go('a', 0, 1), go('ArrowDown', 0, 1, { altKey: true })]).toEqual([
      undefined,
      undefined,
    ]);
  });
});

describe('the sheet', () => {
  const COLUMNS = ['A', 'B', 'C'].map((title) => ({ id: title, title }));
  const show = async (more: Partial<SheetViewProps> = {}): Promise<void> => {
    draw(ui.SheetView, {
      label: 'Numbers',
      columns: COLUMNS,
      rows: { count: 100_000, text: (row, column) => `${String(row)}.${String(column)}` },
      ...more,
    });
    await flush(60);
  };
  const key = async (name: string, more: KeyboardEventInit = {}): Promise<void> => {
    one('[role="grid"]').dispatchEvent(
      new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...more }),
    );
    await flush(60);
  };
  const cell = (row: number, column: number): HTMLElement =>
    one(`[data-row="${String(row)}"][data-column="${String(column)}"]`);
  const chosen = (): string[] => all('[aria-selected="true"]').map((el) => el.textContent);
  const copy = (): string => {
    const clipboardData = new DataTransfer();
    const e = Object.assign(new Event('copy', { bubbles: true, cancelable: true }), {
      clipboardData,
    });
    one('[role="grid"]').dispatchEvent(e);
    return clipboardData.getData('text/plain');
  };
  const press = async (el: HTMLElement, more: MouseEventInit = {}): Promise<void> => {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, ...more }));
    await flush(60);
  };

  test('draws few of many rows, and says how many there are', async () => {
    await show();
    const grid = one('[role="grid"]');
    expect([grid.getAttribute('aria-rowcount'), grid.getAttribute('aria-colcount')]).toEqual([
      '100001',
      '4',
    ]);
    expect(all('[role="row"]').length).toBeLessThan(40);
    expect(cell(0, 0).closest('[role="row"]')?.getAttribute('aria-rowindex')).toBe('2');
  });
  test('chooses with the keys and Shift, and copies a table', async () => {
    await show();
    expect(copy()).toBe('');
    await key('ArrowDown');
    expect(one('[role="grid"]').getAttribute('aria-activedescendant')).toBe(cell(1, 0).id);
    expect([chosen(), copy()]).toEqual([['1.0'], '1.0']);
    await key('ArrowRight', { shiftKey: true });
    await key('ArrowDown', { shiftKey: true });
    expect(chosen()).toEqual(['1.0', '1.1', '2.0', '2.1']);
    expect(copy()).toBe('1.0\t1.1\n2.0\t2.1');
    expect(one('.soroe-name').textContent).toBe('2 rows × 2 columns');
  });
  test('is on the first cell when the keys bring the focus, and on none for a press', async () => {
    await show();
    const grid = one('[role="grid"]');
    // happy-dom does not know where a focus comes from
    let isByKeys = false;
    Object.defineProperty(grid, 'matches', { value: () => isByKeys });
    grid.focus();
    await flush(60);
    expect(chosen()).toEqual([]);
    grid.blur();
    isByKeys = true;
    grid.focus();
    await flush(60);
    expect(chosen()).toEqual(['0.0']);
  });
  test('chooses all with the titles, a whole row, and with a press and Shift', async () => {
    await show({
      rows: [
        ['1', 'a\tb', ''],
        ['2', '"', 'c'],
      ],
    });
    await key('a', { ctrlKey: true });
    expect(copy()).toBe('A\tB\tC\n1\t"a\tb"\t\n2\t""""\tc');
    await press(all('[role="rowheader"]')[1] ?? cell(0, 0));
    expect(copy()).toBe('2\t""""\tc');
    await press(cell(0, 1));
    await press(cell(1, 2), { shiftKey: true });
    expect(chosen()).toEqual(['a\tb', '', '"', 'c']);
  });
  test('does not copy more cells than the page can take, and says so', async () => {
    await show({ rows: { count: 2_000_000, text: () => '' } });
    await key('a', { ctrlKey: true });
    expect([copy(), all('button').length]).toEqual(['', 0]);
    expect(document.body.textContent).toContain('Too many cells to copy');
    await key('ArrowUp');
    expect(all('button').length).toBe(1);
    expect(document.body.textContent).not.toContain('Too many cells to copy');
  });
  test('drags over cells with the mouse, and not with a finger', async () => {
    await show();
    const pointer = (type: string, el: Element, pointerType: string): void => {
      el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType, button: 0 }));
    };
    pointer('pointerdown', cell(0, 0), 'touch');
    pointer('pointermove', cell(1, 1), 'touch');
    await flush(60);
    expect(chosen()).toEqual([]);
    pointer('pointerdown', cell(0, 0), 'mouse');
    pointer('pointermove', cell(1, 1), 'mouse');
    pointer('pointerup', document.body, 'mouse');
    pointer('pointermove', cell(2, 2), 'mouse');
    await flush(60);
    expect(chosen()).toEqual(['0.0', '0.1', '1.0', '1.1']);
  });
  test('sorts with a press or Enter on a title', async () => {
    const onSort = mock((): void => undefined);
    await show({ onSort });
    await press(cell(-1, 1));
    await show({ onSort, sort: { column: 'B', direction: 'ascending' } });
    expect(cell(-1, 1).getAttribute('aria-sort')).toBe('ascending');
    await key('ArrowUp');
    await key('ArrowRight');
    await key('Enter');
    expect(onSort.mock.calls as unknown[][]).toEqual([
      [{ column: 'B', direction: 'ascending' }],
      [{ column: 'B', direction: 'descending' }],
    ]);
    // Without it a title is chosen as any cell
    await show({ onSort: undefined });
    await press(cell(-1, 2));
    expect(copy()).toBe('C');
  });
  test('draws merged cells once, with the look they are given; the rest is hidden or stays', async () => {
    await show({
      columns: [...COLUMNS, { id: 'D', title: 'D', width: 0 }],
      merges: [{ row: 0, column: 0, rows: 2, columns: 2 }],
      frozen: { rows: 2, columns: 1 },
      cellStyle: (row) => (row === 0 ? { background: 'red' } : undefined),
      cell: (text) => `<${text}>`,
      paper: true,
    });
    const first = cell(0, 0);
    expect([first.getAttribute('aria-rowspan'), first.getAttribute('aria-colspan')]).toEqual([
      '2',
      '2',
    ]);
    expect([first.style.height, first.style.width, first.style.background]).toEqual([
      '56px',
      '240px',
      'red',
    ]);
    expect(first.textContent).toBe('<0.0>');
    expect(all('[data-row="1"][data-column="1"]').length).toBe(0);
    expect(all('[data-column="3"]').length).toBe(0);
    // In the part that does not scroll
    expect(first.closest('.soroe-head')).not.toBeNull();
    expect(cell(2, 0).closest('.soroe-lead')).not.toBeNull();
    expect(one('[role="grid"]').dataset['soroeTheme']).toBe('light');
  });
  test('Enter presses the link in a cell, whose own keys and presses are its own', async () => {
    const onClick = mock((): void => undefined);
    const { jsx } = await import('#preact');
    await show({ cell: (text) => jsx('button', { onClick, children: text }) });
    await key('ArrowDown');
    await key('Enter');
    expect(onClick).toHaveBeenCalledTimes(1);
    const button = cell(2, 2).querySelector('button');
    button?.click();
    button?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    await flush(60);
    expect(chosen()).toEqual(['1.0']);
  });
  test('keeps to the rows that are left', async () => {
    await show({ rows: [['a'], ['b'], ['c']] });
    await key('End', { ctrlKey: true });
    await show({ rows: [['a']] });
    expect(one('.soroe-name').textContent).toBe('C 1');
    await show({ rows: [] });
    expect(all('[role="gridcell"]')).toEqual([]);
    await key('ArrowDown');
    expect(copy()).toBe('C');
  });
});
