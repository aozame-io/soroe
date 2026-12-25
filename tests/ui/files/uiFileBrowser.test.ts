/** The files and folders of a storage: the list, choosing, keys and new names. */
import { describe, expect, mock, test } from 'bun:test';

import type { Sort } from '../../../packages/ui/jsx/index';
import { flush, setupDom } from '../../dom';
import { all, named, one } from '../../stage';
import {
  chosen,
  forFile,
  forFiles,
  forName,
  idsIn,
  key,
  order,
  press,
  row,
  rows,
  setupFiles,
  show,
} from './fileList';

setupDom();
setupFiles();

describe('the list', () => {
  test('is a named grid, folders first, each file with its kind, day and size', async () => {
    await show();
    expect([one('[role="grid"]').getAttribute('aria-label'), order()]).toEqual([
      'My files',
      'pbns',
    ]);
    expect([...row('b').querySelectorAll('[role="gridcell"]')].map((c) => c.textContent)).toEqual([
      '',
      'Dec 22, 2026',
      '84 kB',
    ]);
    expect(row('b').textContent).toContain('Spreadsheet');
    expect(named('Uploading Song.mp3')).toBeDefined();
    expect(row('s').getAttribute('aria-busy')).toBe('true');
  });
  test('a head sorts, turns the second time, and says it', async () => {
    const onSort = mock((_sort: Sort): void => undefined);
    await show({ onSort });
    const head = (name: string): HTMLElement => {
      const found = all('[role="columnheader"] button').find((b) => b.textContent.includes(name));
      if (found === undefined) throw new Error(`no head ${name}`);
      return found;
    };
    head('Size').click();
    await flush(60);
    expect(order()).toBe('pnbs');
    head('Size').click();
    await flush(60);
    expect(order()).toBe('pbns');
    expect(onSort.mock.calls).toEqual([
      [{ column: 'size', direction: 'ascending' }],
      [{ column: 'size', direction: 'descending' }],
    ]);
    expect(all('[role="status"]').some((el) => el.textContent.includes('Size'))).toBe(true);
  });
  test('the app can keep the order, or have none, and add columns', async () => {
    await show({ sort: null });
    expect(order()).toBe('npbs');
    await show({
      sort: { column: 'end', direction: 'descending' },
      columns: [{ id: 'end', title: 'End', value: ({ name }) => name.at(-1), cell: () => '!' }],
    });
    expect(order()).toBe('pbns');
  });
  test('without files it shows what the app says, a sign of waiting, or what went wrong', async () => {
    await show({ items: [], empty: 'Nothing' });
    expect(one('.soroe-browser').textContent).toContain('Nothing');
    await show({ items: [], empty: 'Nothing', loading: true });
    expect(one('.soroe-browser').textContent).not.toContain('Nothing');
    expect(one('.soroe-browser').getAttribute('aria-busy')).toBe('true');
    await show({ items: [], empty: 'Nothing', error: 'No connection' });
    expect(one('.soroe-browser').textContent).toContain('No connection');
    expect(one('.soroe-browser').textContent).not.toContain('Nothing');
  });
  test('tiles have no head, and the day and the size below the name', async () => {
    await show({ view: 'tiles' });
    expect(all('[role="columnheader"]')).toEqual([]);
    expect(row('b').textContent).toContain('Dec 22, 2026 · 84 kB');
  });
});

describe('a press', () => {
  test('chooses one, Ctrl one more, Shift all between', async () => {
    await show();
    await press(row('b'));
    expect(chosen()).toBe('b');
    await press(row('s'), { ctrlKey: true });
    expect(chosen()).toBe('bs');
    await press(row('p'));
    await press(row('n'), { shiftKey: true });
    expect(chosen()).toBe('pbn');
    await press(named('Choose Budget.xlsx'));
    expect(chosen()).toBe('pn');
    await press(named('Choose Song.mp3'), { shiftKey: true });
    expect(chosen()).toBe('bns');
  });
  test('on the name, or twice, opens; not a file on its way', async () => {
    const onOpen = forFile();
    await show({ onOpen });
    const name = (id: string) => row(id).querySelector('.soroe-name') ?? row(id);
    await press(name('b'));
    await press(row('p'), { detail: 2 });
    await press(row('s'), { detail: 2 });
    expect(onOpen.mock.calls.map(([file]) => file.id)).toEqual(['b', 'p']);
    await press(name('b'), { metaKey: true });
    expect([chosen(), onOpen.mock.calls.length]).toEqual(['b', 2]);
    expect(name('s').tagName).toBe('SPAN');
  });
  test('of a finger opens, and chooses once something is chosen', async () => {
    const onOpen = forFile();
    await show({ onOpen });
    await press(row('b'), {}, 'touch');
    expect([onOpen.mock.calls.length, chosen()]).toEqual([1, '']);
    await press(named('Choose Budget.xlsx'), {}, 'touch');
    await press(row('n'), {}, 'touch');
    expect([onOpen.mock.calls.length, chosen()]).toEqual([1, 'bn']);
  });
});

describe('the keys', () => {
  test('go through the files, choose, and open', async () => {
    const onOpen = forFile();
    await show({ onOpen });
    expect(rows().map((el) => el.tabIndex)).toEqual([0, -1, -1, -1]);
    row('p').focus();
    expect(await key(row('p'), 'ArrowDown')).toBe(true);
    expect(document.activeElement).toBe(row('b'));
    await key(row('b'), ' ');
    await key(row('b'), 'ArrowDown', { shiftKey: true });
    expect([chosen(), document.activeElement]).toEqual(['bn', row('n')]);
    await key(row('n'), 'Enter');
    await key(row('s'), 'Enter');
    expect(onOpen.mock.calls.map(([file]) => file.id)).toEqual(['n']);
    await key(row('n'), 'a', { ctrlKey: true });
    expect(chosen()).toBe('pbns');
    await key(row('n'), 'Escape');
    expect(chosen()).toBe('');
    await key(row('n'), 'b');
    expect(document.activeElement).toBe(row('b'));
    expect(await key(row('b'), 'ArrowDown', { altKey: true })).toBe(false);
    expect(await key(row('b'), 'c', { ctrlKey: true })).toBe(false);
    expect(await key(row('b'), 'Tab')).toBe(false);
  });
  test('go on from a box that was pressed, except for the one that presses it', async () => {
    const onDelete = forFiles();
    await show({ onDelete });
    const box = named('Choose Budget.xlsx');
    expect(await key(box, ' ')).toBe(false);
    await key(box, 'Delete');
    expect(idsIn(onDelete)).toEqual([['b']]);
    await key(box, 'ArrowDown');
    expect(document.activeElement).toBe(row('n'));
  });
  test('Delete is for all chosen files when the file is one of them, else for it alone', async () => {
    const onDelete = forFiles();
    await show({ onDelete, selected: ['b', 'n'] });
    await key(row('n'), 'Delete');
    await key(row('p'), 'Backspace', { metaKey: true });
    await key(row('p'), 'Backspace');
    expect(idsIn(onDelete)).toEqual([['b', 'n'], ['p']]);
  });
});

describe('a new name', () => {
  const field = (): HTMLInputElement =>
    one('.soroe-main input:not([type="checkbox"])') as HTMLInputElement;
  test('is typed over the old one without its ending, and Enter keeps it', async () => {
    const onRename = forName();
    const onRenaming = mock((_id: string | undefined): void => undefined);
    await show({ onRename, onRenaming });
    await key(row('n'), 'F2');
    expect([field().value, field().selectionStart, field().selectionEnd]).toEqual([
      'Notes.md',
      0,
      5,
    ]);
    field().value = '  Ideas.md ';
    await key(field(), 'Enter');
    expect(onRename.mock.calls.map(([file, name]) => [file.id, name])).toEqual([['n', 'Ideas.md']]);
    expect(onRenaming.mock.calls).toEqual([['n'], [undefined]]);
    expect(document.activeElement).toBe(row('n'));
  });
  test('is dropped by Escape, by an empty field and by the same name', async () => {
    const onRename = forName();
    await show({ onRename });
    // oxlint-disable-next-line no-restricted-syntax -- one after the other, as a person does
    for (const [text, k] of [
      ['Other', 'Escape'],
      [' ', 'Enter'],
      ['Notes.md', 'Enter'],
    ] as const) {
      // oxlint-disable-next-line no-await-in-loop -- as above
      await key(row('n'), 'F2');
      field().value = text;
      // oxlint-disable-next-line no-await-in-loop -- the same
      await key(field(), k);
    }
    expect(onRename).not.toHaveBeenCalled();
    expect(await key(row('n'), 'x')).toBe(true);
  });
  test('is kept when the field is left', async () => {
    const onRename = forName();
    await show({ onRename, renaming: 'n' });
    field().value = 'Ideas.md';
    field().dispatchEvent(new FocusEvent('blur'));
    await flush(60);
    expect(onRename).toHaveBeenCalledTimes(1);
  });
});
