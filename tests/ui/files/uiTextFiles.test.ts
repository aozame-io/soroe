/** The viewers for CSV and JSON where `FilePreview` and `FileContent` open them. */
import { afterEach, describe, expect, test } from 'bun:test';

import { viewerFor } from '../../../packages/ui/jsx/lib/fileReading';
import { flush, setupDom, waitFor } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { en, ja, zhHans } = await import('../../../packages/ui/jsx/lib/words');
const { csvFiles, jsonFiles } = ui;
afterEach(clear);

const open = (name: string, content: string): void => {
  const viewer = viewerFor(name, [csvFiles, jsonFiles]);
  if (viewer === undefined) throw new Error(`Nothing opens ${name}`);
  draw(ui.FileContent, { file: { id: name, name }, source: new Blob([content]), viewer });
};
const titles = (): string[] =>
  all('[role="columnheader"]')
    .map((head) => head.textContent)
    .filter((title) => title !== '');

describe('a file of a storage', () => {
  test('goes to the viewer for the end of its name', () => {
    const names = ['a.CSV', 'a.tsv', 'a.json', 'a.jsonl', 'a.ndjson', 'a.geojson', 'a.txt'];
    expect(names.map((name) => viewerFor(name, [csvFiles, jsonFiles]))).toEqual([
      csvFiles,
      csvFiles,
      jsonFiles,
      jsonFiles,
      jsonFiles,
      jsonFiles,
      undefined,
    ]);
  });
  test('is a table named after it, as high as its box', async () => {
    open('Stock.csv', 'Name,Count\nCups,340');
    await waitFor(() => all('[role="grid"]').length === 1);
    expect(one('[role="grid"]').getAttribute('aria-label')).toBe('Stock.csv');
    expect(titles()).toEqual(['Name', 'Count']);
    expect(all('.is-whole')).toHaveLength(1);
  });
  test('has tabs between its cells when it is a TSV, whatever its texts hold', async () => {
    open('Places.tsv', 'Tokyo, Japan, Asia\nParis, France, Europe');
    await waitFor(() => all('[role="grid"]').length === 1);
    expect(titles()).toEqual(['Tokyo, Japan, Asia']);
  });
  test('is a tree named after it, or says what is wrong in it', async () => {
    open('order.json', '{"id": 1}');
    await waitFor(() => all('[role="tree"]').length === 1);
    expect(one('[role="tree"]').getAttribute('aria-label')).toBe('order.json');
    open('broken.json', '{"id": }');
    await waitFor(() => all('[role="tree"]').length === 0 && all('[role="alert"], pre').length > 0);
  });
});

test('the button below a table copies what is chosen in it', async () => {
  const copied: string[] = [];
  const real = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: (text: string) => Promise.resolve(void copied.push(text)) },
  });
  try {
    draw(ui.CsvViewer, { label: 'Stock', text: 'Name,Count\nCups,340\nTea,12' });
    await flush(60);
    one('[role="rowheader"][data-row="1"]').click();
    await flush(60);
    one('.soroe-device button').click();
    await flush(60);
  } finally {
    if (real === undefined) Reflect.deleteProperty(navigator, 'clipboard');
    else Object.defineProperty(navigator, 'clipboard', real);
  }
  expect(copied).toEqual(['Tea\t12']);
});

test('the viewers have their words in each language', () => {
  const said = [en, ja, zhHans].map((words) => [
    words.searchIn('Stock'),
    words.chosenCells(2, 1),
    words.tableSize(1, 1200),
    words.jsonKeys(1),
    words.jsonValues(3),
    words.notJson(2, 7),
  ]);
  expect(said).toEqual([
    [
      'Search in Stock',
      '2 rows × 1 column',
      '1 row, 1,200 columns',
      '1 key',
      '3 values',
      'This is not valid JSON: line 2, column 7.',
    ],
    [
      'Stockの中を検索',
      '2 行 × 1 列',
      '1 行、1,200 列',
      '1 個のキー',
      '3 個の値',
      'JSON として読めません。2 行目の 7 文字目に誤りがあります。',
    ],
    [
      '在Stock中搜索',
      '2 行 × 1 列',
      '1 行，1,200 列',
      '1 个键',
      '3 个值',
      '不是有效的 JSON：第 2 行第 7 个字符处有误。',
    ],
  ]);
});

test('a comment names its place in each language', () => {
  const said = [en, ja, zhHans].map((words) => words.commentOnPlace(words.columnTitle('Price')));
  expect(said).toEqual([
    'Comment on Title Price',
    '列見出し Price にコメントする',
    '评论 列标题 Price',
  ]);
});
