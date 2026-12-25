/** Reading CSV, and what the viewer of it does. */
import { afterEach, describe, expect, test } from 'bun:test';

import type { CsvViewerProps } from '../../../packages/ui/jsx/index';
import { flush, setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { csvSheet } = await import('../../../packages/ui/jsx/lib/csvSheet');
const { typeValue } = await import('../../../packages/ui/jsx/lib/input');

afterEach(clear);

describe('the text', () => {
  test.each([
    ['a;b,c;d\n1;2;3', ';'],
    ['a\tb\n1\t2', '\t'],
    ['a|b\n1|2', '|'],
    ['only one column\nand its row', ','],
    ['"a;b",c\n1,2', ','],
    ['sep=;\na,b;c', ';'],
    ['', ','],
  ])('%j has %j between its cells', (text, separator) => {
    expect(ui.parseCsv(text).separator).toBe(separator);
  });
  test('the mark at the beginning, empty lines and loose quotes do no harm', () => {
    expect(ui.parseCsv('\uFEFFa,b\n\n"1"x,2"3\n\r\n"open,\n').rows).toEqual([
      ['a', 'b'],
      ['1x', '2"3'],
      ['open,\n'],
    ]);
  });
  test('the end of a sample does not tell the separator', () => {
    const row = `${'x'.repeat(3000)},y\n`;
    expect(ui.parseCsv(row.repeat(30)).separator).toBe(',');
  });
  test.each([
    ['1,200.5', 1200.5],
    [' -3 ', -3],
    ['2e3', 2000],
    ['0.5', 0.5],
    ['007', undefined],
    ['1,20', undefined],
    ['12345678901234567', undefined],
    ['', undefined],
    ['3 kg', undefined],
  ])('%j holds the number %p', (cell, number) => {
    expect(ui.numberIn(cell)).toBe(number);
  });
  test('columns without a title have letters', () => {
    expect([0, 25, 26, 701, 702].map(ui.columnLetters)).toEqual(['A', 'Z', 'AA', 'ZZ', 'AAA']);
  });
  test('the longest row says how many columns there are; wide letters make them wide', () => {
    const { columns, rows } = csvSheet(
      [['a'], ['日本語のとても長い名前', '1', ''], ['b', '20']],
      true,
    );
    expect(columns.map(({ title, end }) => [title, end])).toEqual([
      ['a', false],
      ['B', true],
      ['C', false],
    ]);
    expect(columns.map(({ width }) => width)).toEqual([196, 64, 64]);
    expect(rows.length).toBe(2);
  });
  test('one long row among many short ones is no problem', () => {
    const { rows } = ui.parseCsv(`${','.repeat(60_000)}\n${'1\n'.repeat(30_000)}`);
    const from = performance.now();
    const { columns } = csvSheet(rows, true);
    // Every row for every column would take many seconds
    expect(performance.now() - from).toBeLessThan(1500);
    expect([columns.length, columns[0]?.end, columns[1]?.end]).toEqual([60_001, true, false]);
  });
});

describe('the viewer', () => {
  const TEXT = 'Name,Count\nMilk,10\nSugar,9\nCoffee,\n';
  const show = async (more: Partial<CsvViewerProps> = {}): Promise<void> => {
    draw(ui.CsvViewer, { label: 'Stock', text: TEXT, ...more });
    await flush(60);
  };
  const cells = (): string[] => all('[role="gridcell"]').map((el) => el.textContent);
  const search = async (text: string): Promise<void> => {
    const field = one('input');
    if (field instanceof HTMLInputElement) typeValue(field, text);
    await flush(60);
  };

  test('sorts numbers by their amount, and empty cells come last both ways', async () => {
    await show();
    expect(one('.soroe-count').textContent).toBe('3 rows, 2 columns');
    const head = (): HTMLElement => one('[role="columnheader"][data-column="1"]');
    expect(head().getAttribute('aria-sort')).toBe('none');
    head().click();
    await flush(60);
    expect(cells()).toEqual(['Sugar', '9', 'Milk', '10', 'Coffee', '']);
    head().click();
    await flush(60);
    expect(head().getAttribute('aria-sort')).toBe('descending');
    expect(cells()).toEqual(['Milk', '10', 'Sugar', '9', 'Coffee', '']);
    // The numbers stay those of the file
    expect(all('[role="rowheader"]').map((el) => el.textContent)).toEqual(['1', '2', '3']);
  });
  test('shows the rows with all the words, marked', async () => {
    await show();
    await search('su 9');
    expect(cells()).toEqual(['Sugar', '9']);
    expect(all('mark').map((el) => el.textContent)).toEqual(['Su', '9']);
    expect(one('[role="rowheader"]').textContent).toBe('2');
    expect(one('.soroe-count').textContent).toBe('1 result');
    await search('nothing like it');
    expect(one('.soroe-count').textContent).toBe('No results');
  });
  test('a file without titles, and without a search', async () => {
    await show({ header: false, search: false });
    expect(all('[role="columnheader"]').map((el) => el.textContent)).toEqual(['A', 'B']);
    expect([all('[role="row"]').length, all('input').length]).toEqual([5, 0]);
  });
  test('says that it is empty, on its way, or did not come', async () => {
    await show({ text: '' });
    expect(one('.soroe-viewer').textContent).toBe('This file is empty.');
    await show({ text: '', loading: true });
    expect(one('.soroe-viewer').getAttribute('aria-busy')).toBe('true');
    let tries = 0;
    await show({ text: '', error: 'It did not come.', onRetry: () => void (tries += 1) });
    expect(one('[role="status"]').textContent).toBe('It did not come.');
    one('button').click();
    expect(tries).toBe(1);
    // What is there stays
    await show({ error: 'It did not come.' });
    expect(cells().length).toBe(6);
  });
});
