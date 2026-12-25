/** A table to work in as in a spreadsheet. */
import { afterEach, describe, expect, test } from 'bun:test';

import type { DataGridProps } from '../../../packages/ui/jsx/index';
import { flush, setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const { jsx } = await import('#preact');
const { useState } = await import('#jsx');
const ui = await import('../../../packages/ui/jsx/index');

afterEach(clear);

type Item = { id: string; name: string; state: string; count: string };
type Props = DataGridProps<Item>;
const STATES = [
  { id: 'in', title: 'In stock' },
  { id: 'out', title: 'Sold out' },
] as const;
const COLUMNS: Props['columns'] = [
  { id: 'name', title: 'Name', value: ({ name }) => name, edit: 'text' },
  {
    id: 'state',
    title: 'State',
    value: ({ state }) => state,
    cell: ({ state }) => STATES.find(({ id }) => id === state)?.title,
    edit: STATES,
  },
  { id: 'count', title: 'Count', value: ({ count }) => count, edit: 'number', end: true },
  { id: 'double', title: 'Double', value: ({ count }) => String(Number(count) * 2) },
];
const ITEMS: readonly Item[] = [
  { id: 'a', name: 'Beans', state: 'in', count: '12' },
  { id: 'b', name: 'Milk', state: 'out', count: '0' },
];

describe('the data grid', () => {
  const edits: [string, string, string][] = [];
  function Stock(props: Partial<Props>) {
    const [rows, setRows] = useState(ITEMS);
    const given: Props = {
      label: 'Stock',
      columns: COLUMNS,
      rows,
      onEdit: (row, column, value) => {
        edits.push([row.id, column, value]);
        setRows(
          rows.with(
            rows.findIndex(({ id }) => id === row.id),
            { ...row, [column]: value },
          ),
        );
      },
      ...props,
    };
    return jsx(ui.DataGrid<Item>, given);
  }
  const show = async (props: Partial<Props> = {}) => {
    edits.length = 0;
    draw(Stock, props);
    await flush(60);
  };
  const key = async (k: string, more: KeyboardEventInit = {}) => {
    const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...more });
    document.activeElement?.dispatchEvent(e);
    await flush(60);
    return e.defaultPrevented;
  };
  const press = async (el: HTMLElement, detail = 1) => {
    el.focus();
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, detail }));
    await flush(60);
  };
  const cells = () => all('tbody th, tbody td');
  const cell = (row: number, column: number): HTMLElement => {
    const el = cells()[row * COLUMNS.length + column];
    if (el === undefined) throw new Error('no cell');
    return el;
  };
  const focused = () => document.activeElement?.textContent;
  const field = (): HTMLInputElement | HTMLSelectElement =>
    one('input, select') as HTMLInputElement;
  const type = async (text: string) => {
    field().value = text;
    field().dispatchEvent(new Event('input', { bubbles: true }));
    await flush(60);
  };

  test('is a grid of rows whose first cell names the row; one cell takes the Tab key', async () => {
    await show();
    expect(one('table').getAttribute('role')).toBe('grid');
    expect(one('table').getAttribute('aria-label')).toBe('Stock');
    expect(all('thead th').map((el) => el.textContent)).toEqual([
      'Name',
      'State',
      'Count',
      'Double',
    ]);
    expect(cells().map((el) => el.getAttribute('role'))).toEqual([
      'rowheader',
      'gridcell',
      'gridcell',
      'gridcell',
      'rowheader',
      'gridcell',
      'gridcell',
      'gridcell',
    ]);
    expect(cells().map((el) => el.textContent)).toEqual([
      'Beans',
      'In stock',
      '12',
      '24',
      'Milk',
      'Sold out',
      '0',
      '0',
    ]);
    expect(cells().map((el) => el.tabIndex)).toEqual([0, -1, -1, -1, -1, -1, -1, -1]);
    expect(cell(0, 3).getAttribute('aria-readonly')).toBe('true');
    expect(cell(0, 2).getAttribute('aria-readonly')).toBeNull();
    expect(cell(0, 2).classList.contains('is-end')).toBe(true);
  });
  test('a press goes to a cell, and the arrows on from there', async () => {
    await show();
    await press(cell(0, 2));
    expect(cell(0, 2).tabIndex).toBe(0);
    expect(await key('ArrowDown')).toBe(true);
    expect(focused()).toBe('0');
    await key('Home');
    expect(focused()).toBe('Milk');
    expect(await key('Shift')).toBe(false);
  });
  test('Enter edits the text, all of it marked; Enter keeps it and goes down', async () => {
    await show();
    await press(cell(0, 2));
    await key('Enter');
    expect(field().getAttribute('aria-label')).toBe('Count');
    expect(field().getAttribute('inputmode')).toBe('decimal');
    expect(field().value).toBe('12');
    expect(document.activeElement).toBe(field());
    expect(cell(0, 2).classList.contains('is-edited')).toBe(true);
    await type('20');
    // The arrows are the field's own now
    expect(await key('ArrowLeft')).toBe(false);
    expect(all('input')).toHaveLength(1);
    expect(await key('Enter')).toBe(true);
    expect(edits).toEqual([['a', 'count', '20']]);
    expect(all('input')).toEqual([]);
    expect(cell(0, 3).textContent).toBe('40');
    expect(focused()).toBe('0');
  });
  test('a letter starts with that letter; Tab keeps it and goes on beside, Shift and Tab back', async () => {
    await show();
    await press(cell(0, 0));
    await key('C');
    expect(field().value).toBe('C');
    expect(field().getAttribute('inputmode')).toBeNull();
    await type('Cocoa');
    expect(await key('Tab')).toBe(true);
    expect(edits).toEqual([['a', 'name', 'Cocoa']]);
    expect(focused()).toBe('In stock');
    await key('ArrowRight');
    await key('F2');
    await type('7');
    await key('Tab', { shiftKey: true });
    expect(edits[1]).toEqual(['a', 'count', '7']);
    expect(focused()).toBe('In stock');
  });
  test('Escape drops the change, and what was not changed is not told', async () => {
    await show();
    await press(cell(1, 0));
    await key('Enter');
    await type('Cream');
    expect(await key('Escape')).toBe(true);
    expect([all('input'), focused()]).toEqual([[], 'Milk']);
    await key('Enter');
    await key('Enter');
    expect(edits).toEqual([]);
  });
  test('a second press in a row edits; leaving the field keeps the change and the focus stays away', async () => {
    await show();
    await press(cell(1, 0), 2);
    await type('Cream');
    // A press in the cell that is edited is the field's
    field().dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    await flush(60);
    expect(all('input')).toHaveLength(1);
    const other = document.createElement('button');
    document.body.append(other);
    other.focus();
    field().dispatchEvent(new FocusEvent('blur'));
    await flush(60);
    expect(edits).toEqual([['b', 'name', 'Cream']]);
    expect(document.activeElement).toBe(other);
    other.remove();
  });
  test('Delete empties a cell of text; one that is empty, or a choice, stays', async () => {
    await show();
    await press(cell(1, 0));
    expect(await key('Delete')).toBe(true);
    await key('Backspace');
    expect(edits).toEqual([['b', 'name', '']]);
    await press(cell(1, 1));
    await key('Delete');
    expect(edits).toHaveLength(1);
  });
  test('a cell that is only read takes no editing', async () => {
    await show();
    await press(cell(0, 3));
    expect([await key('Enter'), await key('x'), await key('Delete')]).toEqual([
      false,
      false,
      false,
    ]);
    await press(cell(0, 3), 2);
    expect(all('input, select')).toEqual([]);
  });
  test('one of a few is chosen from a list: a pick with the pointer is done at once', async () => {
    await show();
    await press(cell(0, 1));
    await key('x');
    const list = field();
    expect(list.tagName).toBe('SELECT');
    expect([...list.querySelectorAll('option')].map((el) => [el.value, el.selected])).toEqual([
      ['in', true],
      ['out', false],
    ]);
    list.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    list.value = 'out';
    list.dispatchEvent(new Event('change', { bubbles: true }));
    await flush(60);
    expect(edits).toEqual([['a', 'state', 'out']]);
    expect(focused()).toBe('Sold out');
  });
  test('with the arrows the list stays until Enter', async () => {
    await show();
    await press(cell(0, 1));
    await key('Enter');
    await key('ArrowDown');
    field().value = 'out';
    field().dispatchEvent(new Event('change', { bubbles: true }));
    await flush(60);
    expect([edits, all('select').length]).toEqual([[], 1]);
    await key('Enter');
    expect(edits).toEqual([['a', 'state', 'out']]);
    // The row below, whose state it is
    expect([focused(), cell(1, 1).tabIndex]).toEqual(['Sold out', 0]);
  });
  test('the keys of something in a cell are its own; with fewer rows the place stays in the grid', async () => {
    const link = document.createElement('a');
    await show();
    cell(0, 0).append(link);
    const e = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    link.dispatchEvent(e);
    await flush(60);
    expect([e.defaultPrevented, all('input')]).toEqual([false, []]);
    link.remove();
    await press(cell(1, 2));
    draw(Stock, { rows: ITEMS.slice(0, 1) });
    await flush(60);
    expect(cell(0, 2).tabIndex).toBe(0);
  });
  test("keys that come before the field has the focus are the field's", async () => {
    await show();
    // Drawn again between two keys, as in a browser, but with no time for the field to take the focus
    const quick = async (el: HTMLElement, keys: readonly string[]): Promise<void> => {
      /* oxlint-disable no-await-in-loop, no-restricted-syntax -- キーは 1 つずつ届く */
      for (const k of keys) {
        el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
        await Promise.resolve();
        await Promise.resolve();
      }
      /* oxlint-enable no-await-in-loop, no-restricted-syntax */
    };
    cell(0, 0).focus();
    await quick(cell(0, 0), ['T', 'e', 'a', 'ArrowLeft', 'Tab']);
    expect(edits).toEqual([['a', 'name', 'Tea']]);
    cell(0, 1).focus();
    await quick(cell(0, 1), ['Enter', 'x', 'Escape']);
    expect(edits).toHaveLength(1);
    // After Enter the text is typed over, as it is once the field has selected it
    await press(cell(1, 2));
    await quick(cell(1, 2), ['Enter', '2', '0', 'Enter']);
    expect(edits[1]).toEqual(['b', 'count', '20']);
    await flush(60);
    expect(all('input, select')).toEqual([]);
  });
  test('an input method that is writing a word keeps Enter for itself', async () => {
    await show();
    await press(cell(0, 0));
    await key('Enter');
    expect(await key('Enter', { isComposing: true })).toBe(false);
    expect(all('input')).toHaveLength(1);
    await key('Escape');
    expect(await key('あ', { isComposing: true })).toBe(false);
    expect(all('input')).toEqual([]);
  });
});
