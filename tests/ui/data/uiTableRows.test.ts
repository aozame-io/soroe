/** A data table that sorts and filters its rows itself, and the rules it goes by. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import type { ComponentChildren } from '#preact';

import type { Column } from '../../../packages/ui/jsx/index';
import { get } from '../../chooseLists';
import { flush, setupDom } from '../../dom';

setupDom();
const { jsx, render } = await import('#preact');
const ui = await import('../../../packages/ui/jsx/index');
const { isFiltering, passes, valuesOf } = await import('../../../packages/ui/jsx/lib/tableRows');
const { en, ja, zhHans } = await import('../../../packages/ui/jsx/lib/words');

afterEach(() => render(null, document.body));
const draw = async (view: ComponentChildren): Promise<void> => {
  render(view, document.body);
  await flush(60);
};
const all = (selector: string): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>(selector),
];
const names = (): string[] => all('tbody th').map((el) => el.textContent);
const type = async (selector: string, text: string): Promise<void> => {
  const field = get(selector) as HTMLInputElement;
  field.value = text;
  field.dispatchEvent(new Event('input', { bubbles: true }));
  await flush(60);
};
const click = async (selector: string): Promise<void> => {
  get(selector).click();
  await flush(60);
};

type Row = { id: string; name: string; size: number | undefined; kind: string; day: string };
const rows: Row[] = [
  { id: 'a', name: 'file10', size: 30, kind: 'doc', day: '2026-12-22' },
  { id: 'b', name: 'File2', size: undefined, kind: 'pic', day: '2026-12-01T09:30' },
  { id: 'c', name: 'ファイル', size: 4, kind: 'doc', day: '2026-11-30' },
  { id: 'd', name: 'file1', size: 100, kind: 'pic', day: '' },
];
const columns: Column<Row>[] = [
  {
    id: 'name',
    title: 'Name',
    sortable: true,
    filter: 'text',
    value: ({ name }: Row) => name,
    cell: ({ name }: Row) => name,
  },
  {
    id: 'size',
    title: 'Size',
    sortable: true,
    filter: 'number',
    value: ({ size }: Row) => size,
    cell: ({ size }: Row) => String(size ?? '-'),
  },
  {
    id: 'kind',
    title: 'Kind',
    filter: 'select',
    value: ({ kind }: Row) => kind,
    cell: ({ kind }: Row) => kind,
  },
  {
    id: 'day',
    title: 'Day',
    filter: 'date',
    value: ({ day }: Row) => day,
    cell: ({ day }: Row) => day,
  },
];
const table = { label: 'Files', columns, rows, locale: 'en' };

describe('the rules', () => {
  test('text is in the order of the language, numbers by amount, and nothing comes last', () => {
    const sorted = (column: string, direction: 'ascending' | 'descending'): string[] =>
      ui.sortRows(rows, columns, { column, direction }, 'en').map(({ id }) => id);
    expect(sorted('name', 'ascending')).toEqual(['d', 'b', 'a', 'c']);
    expect(sorted('size', 'ascending')).toEqual(['c', 'a', 'd', 'b']);
    expect(sorted('size', 'descending')).toEqual(['d', 'a', 'c', 'b']);
    expect(sorted('nothing', 'ascending')).toEqual(['a', 'b', 'c', 'd']);
    expect(ui.sortRows(rows, columns, null)).toBe(rows);
  });
  test('rows that are equal keep their order, numbers come before text', () => {
    const mixed = [{ v: 'b' }, { v: 2 }, { v: 'a' }, { v: 2 }, { v: Number.NaN }, { v: 1 }];
    const by = [{ id: 'v', value: ({ v }: { v: string | number }) => v }];
    const sorted = ui.sortRows(mixed, by, { column: 'v', direction: 'ascending' }, 'en');
    expect(sorted.map((row) => mixed.indexOf(row))).toEqual([5, 1, 3, 2, 0, 4]);
  });
  test('a filter that asks for nothing shows everything', () => {
    [{ text: ' ' }, { values: [] }, { min: undefined }, { from: '' }, {}].forEach((none) => {
      expect([isFiltering(none), passes(undefined, none)]).toEqual([false, true]);
    });
    expect(isFiltering(undefined)).toBe(false);
    expect(ui.filterRows(rows, columns, { name: { text: '' }, other: { text: 'x' } })).toBe(rows);
  });
  test.each([
    [{ text: 'ＦＩＬＥ 1' }, 'file10', true],
    [{ text: 'ふぁいる' }, 'ファイル', true],
    [{ text: 'file x' }, 'file10', false],
    [{ values: ['4'] }, 4, true],
    [{ min: 4, max: 4 }, '4', true],
    [{ min: 5 }, 4, false],
    [{ max: 3 }, 'four', false],
    [{ max: 3 }, ' ', false],
    [{ from: '2026-12-01', to: '2026-12-01' }, '2026-12-01T23:59', true],
    [{ from: '2026-12-02' }, '2026-12-01', false],
    [{ to: '2026-11-30' }, '2026-12-01', false],
    [{ text: 'a' }, null, false],
  ])('%j and %j', (filter, value, expected) => {
    expect(passes(value, filter)).toBe(expected);
  });
  test('the values to choose from are there once each, in order', () => {
    expect(valuesOf(rows, ({ kind }) => kind, 'en')).toEqual(['doc', 'pic']);
    expect(valuesOf(rows, ({ size }) => size)).toEqual(['4', '30', '100']);
  });
});

describe('a data table with values', () => {
  test('sorts by itself, tells it, and says it to screen readers', async () => {
    const onSort = mock((_sort: { direction: string }): void => undefined);
    await draw(jsx(ui.DataTable<Row>, { ...table, onSort }));
    expect(names()).toEqual(['file10', 'File2', 'ファイル', 'file1']);
    await click('th button');
    expect(names()).toEqual(['file1', 'File2', 'file10', 'ファイル']);
    expect(get('[role="status"]').textContent).toBe('Name, ascending');
    await click('th button');
    expect(names()).toEqual(['ファイル', 'file10', 'File2', 'file1']);
    expect(get('th[aria-sort]').getAttribute('aria-sort')).toBe('descending');
    expect(onSort.mock.calls.map(([sort]) => sort.direction)).toEqual(['ascending', 'descending']);
  });
  test('starts as asked, and an order of yours wins over its own', async () => {
    const defaultSort = { column: 'size', direction: 'descending' } as const;
    await draw(jsx(ui.DataTable<Row>, { ...table, defaultSort }));
    expect(names()[0]).toBe('file1');
    await draw(jsx(ui.DataTable<Row>, { ...table, defaultSort, sort: null }));
    expect(names()[0]).toBe('file10');
    expect(all('[aria-sort]')).toEqual([]);
  });
  test('filters by text, by numbers, by days and by choices, and counts what is left', async () => {
    const onFilter = mock();
    await draw(jsx(ui.DataTable<Row>, { ...table, onFilter }));
    expect(all('[role="dialog"]').map((el) => el.getAttribute('aria-label'))).toEqual([
      'Filter by Name',
      'Filter by Size',
      'Filter by Kind',
      'Filter by Day',
    ]);
    await type('input[type="search"]', 'FILE');
    expect(names()).toEqual(['file10', 'File2', 'file1']);
    expect(get('[role="status"]').textContent).toBe('3 results');
    expect(get('button[aria-label="Filtered by Name"]')).toBeDefined();
    const [min, max] = all('input[inputmode="decimal"]');
    await type(`#${min?.id ?? ''}`, '１０');
    await type(`#${max?.id ?? ''}`, '50.');
    expect((max as HTMLInputElement).value).toBe('50.');
    expect(names()).toEqual(['file10']);
    expect(onFilter.mock.calls.at(-1)).toEqual([
      { name: { text: 'FILE' }, size: { min: 10, max: 50 } },
    ]);
    await type(`#${max?.id ?? ''}`, 'x');
    expect(names()).toEqual(['file10', 'file1']);
    // The button in the panel of a column clears that column; the one below, all of them
    await click('[aria-label="Filter by Name"] button');
    expect(names()).toEqual(['file10', 'file1']);
    await click('[aria-label="Filter by Size"] button');
    expect(names()).toHaveLength(4);
    expect(get('[role="status"]').textContent).toBe('');
  });
  test('the choices are the values of the rows, or yours', async () => {
    await draw(jsx(ui.DataTable<Row>, table));
    const boxes = all('[aria-label="Filter by Kind"] input') as HTMLInputElement[];
    expect(all('[aria-label="Filter by Kind"] label').map((el) => el.textContent)).toEqual([
      'doc',
      'pic',
    ]);
    boxes[1]?.click();
    await flush(60);
    expect(names()).toEqual(['File2', 'file1']);
    boxes[0]?.click();
    await flush(60);
    expect(names()).toHaveLength(4);
    boxes[0]?.click();
    await flush(60);
    expect(names()).toEqual(['File2', 'file1']);
    const kind: Column<Row> = {
      id: 'kind',
      title: 'Kind',
      filter: [{ id: 'pic', title: 'Picture' }],
      value: (row) => row.kind,
      cell: (row) => row.kind,
    };
    const noValue: Column<Row> = { id: 'x', title: 'X', filter: 'select', cell: () => '' };
    await draw(
      jsx(ui.DataTable<Row>, { ...table, columns: [...columns.slice(0, 1), kind, noValue] }),
    );
    expect(all('[role="dialog"] label').map((el) => el.textContent)).toEqual(['Picture']);
  });
  test('with nothing left it says so, and one press brings the rows back', async () => {
    const onFilter = mock();
    const props = { ...table, onFilter, onSelect: mock(), selected: ['a'] };
    await draw(
      jsx(ui.DataTable<Row>, { ...props, defaultFilters: { day: { from: '2027-01-01' } } }),
    );
    expect(get('tbody td').textContent).toBe('No results');
    expect(get('tbody td').getAttribute('colspan')).toBe('5');
    const clear = all('button').find((el) => el.textContent === 'Clear filters');
    clear?.click();
    await flush(60);
    expect(names()).toHaveLength(4);
    expect(onFilter.mock.calls).toEqual([[{}]]);
  });
  test('choosing all takes the rows that are shown, and keeps the hidden ones', async () => {
    const onSelect = mock();
    const filters = { kind: { values: ['doc'] } };
    await draw(jsx(ui.DataTable<Row>, { ...table, filters, onSelect, selected: ['b'] }));
    const box = get('thead input[type="checkbox"]') as HTMLInputElement;
    box.checked = true;
    box.dispatchEvent(new Event('change', { bubbles: true }));
    expect(onSelect.mock.calls).toEqual([[['b', 'a', 'c']]]);
  });
  test('without values it only tells what is asked, as for a server', async () => {
    const onFilter = mock();
    const plain = columns.map(({ value: _value, ...column }) => column);
    await draw(jsx(ui.DataTable<Row>, { ...table, columns: plain, onFilter }));
    await type('input[type="search"]', 'zzz');
    expect(names()).toHaveLength(4);
    expect(onFilter.mock.calls).toEqual([[{ name: { text: 'zzz' } }]]);
  });
  test('opening a filter puts the focus in its first field', async () => {
    await draw(jsx(ui.DataTable<Row>, table));
    const panel = get('[role="dialog"]');
    Object.assign(panel, { matches: () => true });
    panel.dispatchEvent(new Event('toggle'));
    expect(document.activeElement).toBe(get('input[type="search"]'));
  });
  test('the words are there in Japanese and Chinese', () => {
    [en, ja, zhHans].forEach((words) => {
      expect(words.filterBy('X')).toContain('X');
      expect(words.filteredBy('X')).not.toBe(words.filterBy('X'));
      expect(words.sortedBy('X', 'ascending')).not.toBe(words.sortedBy('X', 'descending'));
    });
  });
});
