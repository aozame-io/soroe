/** Reading JSON for showing it, and the tree that shows it. */
import { afterEach, describe, expect, test } from 'bun:test';

import type { JsonViewerProps } from '../../../packages/ui/jsx/index';
import { flush, setupDom } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { readJson } = await import('../../../packages/ui/jsx/lib/json');
const { aroundOf, itemWith, jsonHits, jsonItems, openedTo, rowText } =
  await import('../../../packages/ui/jsx/lib/jsonItems');
const { typeValue } = await import('../../../packages/ui/jsx/lib/input');

afterEach(clear);

const itemsOf = (text: string) => {
  const { root } = readJson(text);
  return root === undefined ? [] : jsonItems(root);
};

describe('the text', () => {
  test.each([
    ['{\n  "a": 1,\n}', 3, 1],
    ['[1 2]', 1, 4],
    ['"abc', 1, 5],
    ['{"a": tru}', 1, 7],
    ['1\r\n\r\n2 x', 3, 3],
    [String.raw`["a\u12g4"]`, 1, 5],
    ['', 1, 1],
  ])('%j is wrong in line %d, column %d', (text, line, column) => {
    expect(readJson(text).mistake).toEqual({ line, column });
  });
  test('a value on each line is a list, with the mark at the beginning too', () => {
    const read = readJson('\uFEFF{"a":1}\n{"a":2}\r\n');
    expect([read.root?.kind, read.root?.entries?.length]).toEqual(['array', 2]);
    expect(readJson('{"a":1} {"a":2}').root).toBeUndefined();
  });
  test('a key that is there twice, and keys that are numbers, stay as they are', () => {
    expect(itemsOf('{"b":1,"2":2,"1":3,"b":4}').map(({ title }) => title)).toEqual([
      'b',
      '2',
      '1',
      'b',
    ]);
  });
  test('depth is no problem', () => {
    const deep = '['.repeat(100_000) + ']'.repeat(100_000);
    expect(readJson(deep).root?.to).toBe(200_000);
  });
});

describe('the items', () => {
  test('have the way to them as code writes it', () => {
    const items = itemsOf('{"a":[{"b c":1}],"名":2,"2x":3}');
    expect(itemWith(items, '/0/0/0')?.path).toBe('$.a[0]["b c"]');
    expect(items.map(({ path }) => path)).toEqual(['$.a', '$.名', '$["2x"]']);
    expect(itemWith(items, '/9')).toBeUndefined();
    expect(itemWith(items, undefined)).toBeUndefined();
  });
  test('of a long list come in groups', () => {
    const items = itemsOf(JSON.stringify(Array.from({ length: 250 }, (_, i) => i)));
    expect(items.map(({ title, path }) => [title, path])).toEqual([
      ['0 … 99', '$'],
      ['100 … 199', '$'],
      ['200 … 249', '$'],
    ]);
    expect(items[2]?.children).toHaveLength(50);
    expect(itemWith(items, '/249')?.path).toBe('$[249]');
  });
  test('open level by level, until there are too many', () => {
    const items = itemsOf('{"a":{"b":{"c":1}},"d":[1,2]}');
    expect(openedTo(items, 1, 100)).toEqual(['/0', '/1']);
    expect(openedTo(items, Infinity, 100)).toEqual(['/0', '/1', '/0/0']);
    expect(openedTo(items, Infinity, 3)).toEqual(['/0']);
    expect(openedTo(items, 0, 100)).toEqual([]);
  });
  test('many results at the bottom of a deep text are found at once', () => {
    const [deep, many] = [3000, 10_000];
    const text = `${'['.repeat(deep)}${Array.from({ length: many }, () => '1').join(',')}${']'.repeat(deep)}`;
    const { root } = readJson(text);
    if (root === undefined) throw new Error('not read');
    const from = performance.now();
    const hits = jsonHits(text, root, ['1'], many);
    const around = aroundOf(root, hits.at(-1) ?? '');
    // All that is around each of them would take seconds
    expect(performance.now() - from).toBeLessThan(700);
    // And the group of 100 that it is in
    expect([hits.length, around.length]).toEqual([many, deep]);
  });
  test('a long text is cut in its row', () => {
    const text = JSON.stringify('x'.repeat(500));
    const { root } = readJson(text);
    expect(root === undefined ? '' : rowText(text, root)).toHaveLength(201);
  });
});

describe('the viewer', () => {
  const TEXT =
    '{"id":12345678901234567890,"list":[{"name":"Milk"},{"name":"Oat milk"}],"none":null}';
  const show = async (more: Partial<JsonViewerProps> = {}): Promise<void> => {
    draw(ui.JsonViewer, { label: 'Order', text: TEXT, ...more });
    await flush(60);
  };
  const rows = (): string[] => all('[role="treeitem"]').map((el) => el.textContent);
  const press = async (el: HTMLElement): Promise<void> => {
    el.click();
    await flush(60);
  };
  const button = (text: string): HTMLElement => {
    const found = all('button').find((el) => el.textContent === text);
    if (found === undefined) throw new Error(`no button ${text}`);
    return found;
  };
  const search = async (text: string): Promise<void> => {
    const field = one('input');
    if (field instanceof HTMLInputElement) typeValue(field, text);
    await flush(60);
  };
  const barText = (): string[] => [one('.soroe-name').textContent, one('.soroe-text').textContent];

  test('shows each value as it is written, and the chosen one whole below', async () => {
    await show({ open: 0 });
    expect(rows()).toEqual(['id: 12345678901234567890', 'list: [ 2 values ]', 'none: null']);
    expect(barText()).toEqual(['$', '3 keys']);
    await press(one('[data-item="/1"]'));
    expect(rows().slice(2, 4)).toEqual(['0: { 1 key }', '1: { 1 key }']);
    await press(one('[data-item="/0"]'));
    expect(barText()).toEqual(['$.id', '12345678901234567890']);
  });
  test('opens and closes all', async () => {
    await show();
    await press(button('Open all'));
    expect(rows()).toContain('name: "Oat milk"');
    await press(button('Close all'));
    expect(rows().length).toBe(3);
  });
  test('goes from one result to the next, opens what they are in, and goes round', async () => {
    await show({ open: 0 });
    await search('milk');
    expect(one('.soroe-count').textContent).toBe('1 of 2');
    expect(barText()).toEqual(['$.list[0].name', 'Milk']);
    expect(all('mark').map((el) => el.textContent)).toEqual(['Milk']);
    one('input').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await flush(60);
    expect(barText()).toEqual(['$.list[1].name', 'Oat milk']);
    await press(named('Next result'));
    expect(one('.soroe-count').textContent).toBe('1 of 2');
    await press(named('Previous result'));
    expect(one('.soroe-count').textContent).toBe('2 of 2');
    await search('tea');
    expect(one('.soroe-count').textContent).toBe('No results');
    await search('');
    expect(one('.soroe-count').textContent).toBe('');
  });
  test('copies the way to a value, and the value: a text without its quotes', async () => {
    const copied: string[] = [];
    const real = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: (text: string) => Promise.resolve(void copied.push(text)) },
    });
    try {
      await show();
      await press(button('Copy'));
      await search('oat');
      await press(button('Copy path'));
      await press(button('Copy'));
    } finally {
      if (real === undefined) Reflect.deleteProperty(navigator, 'clipboard');
      else Object.defineProperty(navigator, 'clipboard', real);
    }
    expect(copied).toEqual([TEXT, '$.list[1].name', 'Oat milk']);
  });
  test('another text starts anew', async () => {
    await show();
    await search('oat');
    await show({ text: '[true]' });
    expect([rows(), barText()]).toEqual([['0: true'], ['$', '1 value']]);
    await show({ text: '7', search: false });
    expect([rows(), all('input').length]).toEqual([['7'], 0]);
  });
  test('says where it is not JSON, what is on its way, and that it is empty', async () => {
    await show({ text: '{\n "a": yes }' });
    expect(one('[role="status"]').textContent).toBe('This is not valid JSON: line 2, column 7.');
    expect(one('pre').textContent).toBe('{\n "a": yes }\n      ^');
    await show({ text: ' \n' });
    expect(one('.soroe-viewer').textContent).toBe('This file is empty.');
    await show({ text: '', loading: 'Fetching' });
    expect(one('[role="status"]').textContent).toBe('Fetching');
  });
});
