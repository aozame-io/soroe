/** Comments in the viewers of CSV and JSON: marks on cells and values, and new ones from there. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import type {
  CommentThread,
  CsvPlace,
  CsvViewerProps,
  JsonPlace,
  JsonViewerProps,
} from '../../../packages/ui/jsx/index';
import { flush, setupDom } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { typeValue } = await import('../../../packages/ui/jsx/lib/input');
afterEach(clear);

const threadOn = <Place extends CsvPlace | JsonPlace>(
  id: string,
  place: Place,
  resolved = false,
): CommentThread<Place> => ({ id, place, resolved, entries: [{ id, name: 'Ada', text: id }] });
const pins = (): string[] =>
  all('[aria-label^="Comment by"]').map((el) => el.getAttribute('aria-label') ?? '');
const click = async (el: HTMLElement): Promise<void> => {
  el.click();
  await flush(60);
};
const search = async (text: string): Promise<void> => {
  const field = one('input');
  if (field instanceof HTMLInputElement) typeValue(field, text);
  await flush(60);
};
const card = (id: string): HTMLElement => one(`[data-comment="${id}"]`);
const send = async (text: string): Promise<void> => {
  const field = one('textarea') as HTMLTextAreaElement;
  field.value = text;
  field.dispatchEvent(new Event('input', { bubbles: true }));
  field.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true, cancelable: true }),
  );
  await flush(60);
};
const barName = (): string => one('.soroe-bar > .soroe-name').textContent;
const LOST = 'no longer in the file';

describe('on a table', () => {
  const TEXT = 'Name,Count\nMilk,10\nSugar,9\nCoffee,\n';
  const MILK: CsvPlace = { row: 1, column: 1, quote: { text: 'Milk', after: '\t10' } };
  const NINE: CsvPlace = { row: 2, column: 2, quote: { text: '9', before: 'Sugar\t' } };
  const onAdd = mock((_text: string, _place: CsvPlace) => undefined);
  const show = async (
    threads: CommentThread<CsvPlace>[],
    more: Partial<CsvViewerProps> = {},
  ): Promise<void> => {
    onAdd.mockClear();
    draw(ui.CsvViewer, { label: 'Stock', text: TEXT, comments: { threads, onAdd }, ...more });
    await flush(60);
  };
  const cell = (row: number, column: number): HTMLElement =>
    one(`[role="gridcell"][data-row="${row}"][data-column="${column}"]`);
  const key = async (name: string): Promise<void> => {
    one('[role="grid"]').dispatchEvent(
      new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }),
    );
    await flush(60);
  };

  test('nothing is drawn for them without `comments`', async () => {
    draw(ui.CsvViewer, { label: 'Stock', text: TEXT });
    await flush(60);
    await click(cell(0, 0));
    expect(all('section').length).toBe(0);
    expect(all('[data-row] button, .soroe-actions button').map((el) => el.textContent)).toEqual([
      'Copy',
    ]);
  });
  test('a mark stands in its cell, also after sorting, and only for open ones', async () => {
    await show([threadOn('milk', MILK), threadOn('nine', NINE), threadOn('old', MILK, true)]);
    expect(pins()).toEqual(['Comment by Ada: milk', 'Comment by Ada: nine']);
    expect(cell(0, 0).querySelector('[aria-label="Comment by Ada: milk"]')).not.toBeNull();
    await click(one('[role="columnheader"][data-column="1"]'));
    expect(cell(1, 0).querySelector('[aria-label="Comment by Ada: milk"]')).not.toBeNull();
    expect(cell(0, 1).style.backgroundColor).toContain('warning-soft');
    expect(cell(0, 0).style.backgroundColor).toBe('');
  });
  test('a press on a mark opens the list there; Enter on the cell does too', async () => {
    await show([threadOn('milk', MILK)]);
    await click(cell(0, 0));
    await key('Enter');
    expect(one('section').hidden).toBe(false);
    expect(card('milk').textContent).toContain('Name 1');
    expect(named('Comment by Ada: milk').getAttribute('aria-pressed')).toBe('true');
  });
  test('two on one cell have one mark: that of the chosen one', async () => {
    await show([threadOn('first', MILK), threadOn('second', MILK)]);
    expect(pins()).toEqual(['Comment by Ada: first']);
    await click(named('2 open comments'));
    await click(card('second'));
    expect(pins()).toEqual(['Comment by Ada: second']);
  });
  test('one that is chosen in the list chooses its cell, and ends a search that left it out', async () => {
    await show([threadOn('nine', NINE), threadOn('milk', MILK)]);
    await click(named('2 open comments'));
    expect(all('[data-comment]').map((el) => el.dataset['comment'])).toEqual(['milk', 'nine']);
    await search('milk');
    expect(all('[role="gridcell"]').length).toBe(2);
    await click(card('milk'));
    expect(all('[role="gridcell"]').length).toBe(2);
    expect(barName()).toBe('Name 1');
    await click(card('nine'));
    expect(all('[role="gridcell"]').length).toBe(6);
    expect(barName()).toBe('Count 2');
  });
  test('the button below the table and the plus are for the chosen cell', async () => {
    await show([]);
    await click(cell(1, 1));
    await click(named('Comment on Count 2'));
    expect(cell(1, 1).style.backgroundColor).toContain('warning-soft');
    await send('Only nine?');
    expect(onAdd.mock.calls).toEqual([['Only nine?', NINE]]);
    await click(named('Add a comment'));
    expect(all('textarea').length).toBe(1);
  });
  test('with no cell chosen the plus asks for one, and a press does not sort then', async () => {
    await show([]);
    await click(named('Comments'));
    await click(named('Add a comment'));
    expect(document.body.textContent).toContain('Press the cell to comment on.');
    await click(one('[role="columnheader"][data-column="1"]'));
    expect(one('[role="columnheader"][data-column="1"]').getAttribute('aria-sort')).toBe('none');
    expect(one('section').textContent).toContain('Title Count');
    await send('In kilos?');
    const quote = { text: 'Count', before: 'Name\t' };
    expect(onAdd.mock.calls).toEqual([['In kilos?', { row: 0, column: 2, quote }]]);
  });
  test('while it asks, Enter takes the cell that the arrows went to', async () => {
    await show([]);
    await click(named('Comments'));
    await click(named('Add a comment'));
    await key('ArrowDown');
    expect(all('button').some((el) => el.textContent === 'Comment on Name 2')).toBe(true);
    await key('Enter');
    await send('Brown');
    expect(onAdd.mock.calls[0]?.[1]).toMatchObject({ row: 2, column: 1 });
  });
  test('says of one whose cell is gone that it is', async () => {
    await show([threadOn('gone', { row: 2, column: 1, quote: { text: 'Tea' } })]);
    expect(pins()).toEqual([]);
    await click(named('1 open comment'));
    expect(card('gone').textContent).toContain(LOST);
    await click(card('gone'));
    expect(barName()).toBe('Choose a cell to see all of it.');
  });
  test('without `onAdd` they can only be read', async () => {
    await show([threadOn('milk', MILK)], { comments: { threads: [threadOn('milk', MILK)] } });
    await click(cell(1, 1));
    expect(all('button').map((el) => el.textContent)).not.toContain('Comment');
    expect(pins().length).toBe(1);
  });
});

describe('on JSON', () => {
  const TEXT = '{"id":7,"list":[{"name":"Milk"},{"name":"Oat milk"}],"none":null}';
  const OAT: JsonPlace = { path: '$.list[1].name', quote: { text: 'Oat milk' } };
  const onAdd = mock((_text: string, _place: JsonPlace) => undefined);
  const show = async (
    threads: CommentThread<JsonPlace>[],
    more: Partial<JsonViewerProps> = {},
  ): Promise<void> => {
    onAdd.mockClear();
    const comments = { threads, onAdd };
    draw(ui.JsonViewer, { label: 'Order', text: TEXT, open: 0, comments, ...more });
    await flush(60);
  };

  test('one that is chosen in the list opens what its value is in', async () => {
    await show([threadOn('oat', OAT), threadOn('id', { path: '$.id' })]);
    expect(pins()).toEqual(['Comment by Ada: id']);
    await click(named('2 open comments'));
    expect(all('[data-comment]').map((el) => el.dataset['comment'])).toEqual(['id', 'oat']);
    await click(card('oat'));
    expect(barName()).toBe('$.list[1].name');
    expect(pins()).toEqual(['Comment by Ada: id', 'Comment by Ada: oat']);
  });
  test('a press on a mark chooses its value too', async () => {
    await show([threadOn('id', { path: '$.id' })]);
    await click(named('Comment by Ada: id'));
    expect(barName()).toBe('$.id');
    expect(one('section').hidden).toBe(false);
  });
  test('the button below the tree is for the chosen value, else for the whole file', async () => {
    await show([]);
    await click(named('Comment on $'));
    await send('Which shop?');
    await click(one('[data-item="/0"]'));
    await click(named('Comment on $.id'));
    await send('Too short');
    expect(onAdd.mock.calls).toEqual([
      ['Which shop?', { path: '$' }],
      ['Too short', { path: '$.id', quote: { text: '7', after: '\tlist: …\tnone: null' } }],
    ]);
  });
  test('the plus asks for a value, and with one chosen it does not', async () => {
    await show([]);
    await click(named('Comments'));
    await click(named('Add a comment'));
    expect(document.body.textContent).toContain('Press the value to comment on.');
    await click(one('[data-item="/2"]'));
    await send('Why?');
    await click(named('Add a comment'));
    await send('Again');
    expect(onAdd.mock.calls.map(([, { path }]) => path)).toEqual(['$.none', '$.none']);
  });
  test('a group of a long list is no value', async () => {
    await show([], { text: JSON.stringify(Array.from({ length: 150 }, (_, i) => i)) });
    await click(named('Comments'));
    await click(one('[role="treeitem"]'));
    expect(all('[aria-label^="Comment on"]').length).toBe(0);
    await click(named('Add a comment'));
    await click(one('[role="treeitem"]'));
    expect(all('textarea').length).toBe(0);
  });
  test('one on the whole file and one whose value is gone stay in the list', async () => {
    await show([threadOn('all', { path: '$' }), threadOn('gone', { path: '$.nothing' })]);
    expect(pins()).toEqual([]);
    await click(named('2 open comments'));
    expect(card('all').textContent).not.toContain(LOST);
    expect(card('gone').textContent).toContain(LOST);
    await click(card('all'));
    await click(card('gone'));
    expect(barName()).toBe('$');
  });
  test('where the text is not JSON none is called gone', async () => {
    await show([threadOn('id', { path: '$.id' })]);
    await click(named('1 open comment'));
    await show([threadOn('id', { path: '$.id' })], { text: '{"id":' });
    expect(card('id').textContent).not.toContain(LOST);
  });
});
