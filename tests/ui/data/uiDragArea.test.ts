/** `DragArea` and `DragHandle`: the drag of `@soroe/ui/drag` with the words and the menu of Soroe UI. */
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';

import { jsx, useState } from '../../../vendor/preact';
import { standInForPopovers } from '../../chooseLists';
import { setupDom, waitFor } from '../../dom';
import { layOut, point, press } from '../../dragPage';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { zhHans } = await import('../../../packages/ui/jsx/lib/wordsZhHans');
const { ja } = await import('../../../packages/ui/jsx/lib/wordsJa');
const { DragArea, DragHandle, dragItem, dragList, dropPlace, moveBetween, UiProvider } = ui;

let undo = (): void => undefined;
beforeEach(() => {
  standInForPopovers();
  undo = layOut();
});
afterEach(() => {
  clear();
  undo();
});

type Item = { id: string; title: string };
type Lists = { todo: readonly Item[]; done: readonly Item[] };
const FIRST: Lists = {
  todo: [
    { id: 'milk', title: 'Buy milk' },
    { id: 'call', title: 'Call Kim' },
  ],
  done: [{ id: 'tax', title: 'Taxes' }],
};
const AT = { todo: '0,0,100,200', done: '200,0,100,200' };

type AppProps = { look?: 'line'; inRows?: boolean };
function App({ look, inRows = false }: AppProps) {
  const [lists, setLists] = useState(FIRST);
  const [gone, setGone] = useState<string[]>([]);
  const list = (id: 'todo' | 'done') =>
    jsx('ul', {
      ...dragList(id, id === 'todo' ? 'To do' : 'Done'),
      'data-at': AT[id],
      style: inRows ? { display: 'flex' } : {},
      children: lists[id]
        .filter((item) => !gone.includes(item.id))
        .map((item) =>
          jsx(
            'li',
            {
              ...dragItem(item.id),
              children: [jsx(DragHandle, { title: item.title }), item.title],
            },
            item.id,
          ),
        ),
    });
  return jsx(DragArea, {
    className: 'mine',
    ...(look === undefined ? {} : { look }),
    onMove: (move) => setLists(moveBetween(lists, move)),
    onDrop: ({ ids }) => setGone((before) => [...before, ...ids]),
    children: [list('todo'), list('done'), jsx('div', dropPlace('bin', 'Bin'))],
  });
}
const titles = (list: string): (string | undefined)[] =>
  all(`[data-drag-list="${list}"] summary`).map((el) => el.dataset['dragTitle']);
/** By its handle. */
const dragTo = async (title: string, at: readonly [x: number, y: number]): Promise<void> => {
  await point('down', [10, 5], {}, named(`Move ${title}`));
  await point('move', at);
  await point('up', at);
};
const said = (): string | null => one('.mine > [role="status"]').textContent;
const openMenu = async (title: string): Promise<string[]> => {
  const summary = one(`summary[data-drag-title="${title}"]`);
  summary.focus();
  summary.click();
  const details = summary.closest('details');
  await waitFor(() => (details?.querySelectorAll('[role="menuitem"]').length ?? 0) > 0);
  return [...(details?.querySelectorAll('[role="menuitem"]') ?? [])].map((el) =>
    el.textContent.trim(),
  );
};
const choose = (title: string, name: string): void => {
  const items = one(`summary[data-drag-title="${title}"]`)
    .closest('details')
    ?.querySelectorAll<HTMLElement>('[role="menuitem"]');
  [...(items ?? [])].find((el) => el.textContent.trim() === name)?.click();
};

describe('an area', () => {
  test('gives what was dragged to the app, and says it', async () => {
    draw<AppProps>(App, {});
    await dragTo('Buy milk', [210, 35]);
    await waitFor(() => said() !== '');
    expect(titles('done')).toEqual(['Taxes', 'Buy milk']);
    expect(said()).toBe('Buy milk, Done, 2 of 2');
  });
  test('is still one after it was drawn again, and none once it is gone', async () => {
    draw<AppProps>(App, {});
    draw<AppProps>(App, { look: 'line' });
    await dragTo('Buy milk', [10, 190]);
    await waitFor(() => titles('todo')[0] === 'Call Kim');
    const area = one('.mine');
    clear();
    expect(area.dataset['dragArea']).toBeUndefined();
  });
});

describe('a handle', () => {
  test('moves with the keys and keeps the focus', async () => {
    draw<AppProps>(App, {});
    const handle = named('Move Buy milk');
    handle.focus();
    press(handle, 'ArrowDown');
    await waitFor(() => titles('todo')[0] === 'Call Kim');
    await waitFor(() => document.activeElement === named('Move Buy milk'));
    expect(said()).toBe('Buy milk, 2 of 2');
  });
  test('has a menu with where the item can go', async () => {
    draw<AppProps>(App, {});
    expect(await openMenu('Buy milk')).toEqual(['Move down', 'Move to Done', 'Move to Bin']);
    choose('Buy milk', 'Move down');
    await waitFor(() => titles('todo')[0] === 'Call Kim');
    expect(await openMenu('Buy milk')).toContain('Move up');
    choose('Buy milk', 'Move to Done');
    await waitFor(() => titles('done').length === 2);
    await openMenu('Buy milk');
    choose('Buy milk', 'Move to Bin');
    await waitFor(() => titles('done').length === 1);
    expect(said()).toBe('Buy milk, Bin');
  });
  test('says earlier and later in rows, in the language of the provider', async () => {
    const japanese = { locale: 'ja', words: { ja }, children: jsx(App, { inRows: true }) };
    draw(UiProvider, japanese);
    expect(await openMenu('Buy milk')).toEqual([ja.moveLater, ja.moveTo('Done'), ja.moveTo('Bin')]);
    choose('Buy milk', ja.moveTo('Bin'));
    await waitFor(() => said() === ja.movedOnto('Buy milk', 'Bin'));
  });
  test('outside of an area it only shows, and takes a name of its own', async () => {
    draw(DragHandle, { title: 'Buy milk', label: 'Drag the milk' });
    const handle = named('Drag the milk');
    handle.click();
    press(handle, 'ArrowDown');
    expect(all('[role="menuitem"]')).toEqual([]);
  });
});

test('what is said has its words in each language', () => {
  expect([ja.movedOnto('牛乳', 'ごみ箱'), ja.several(3)]).toEqual([
    '牛乳、ごみ箱へ移動しました',
    '3 件',
  ]);
  expect([zhHans.movedOnto('牛奶', '回收站'), zhHans.several(3)]).toEqual([
    '牛奶，已移到回收站',
    '3 项',
  ]);
});
