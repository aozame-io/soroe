/** Lists and tables that load their items part by part. */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import type { ComponentChildren } from '#preact';

import type { ListProps } from '../../../packages/ui/jsx/index';
import { get } from '../../chooseLists';
import { flush, setupDom } from '../../dom';

setupDom();
const { jsx, render } = await import('#preact');
const ui = await import('../../../packages/ui/jsx/index');
const { en, ja, zhHans } = await import('../../../packages/ui/jsx/lib/words');

type Item = { id: string };
type Seen = (entries: { isIntersecting: boolean }[]) => void;

/** happy-dom has no IntersectionObserver: what is watched, and a way to say that it is in sight. */
const watched: { seen: Seen; el: Element }[] = [];
const sight = (isIntersecting: boolean): void => {
  const now = [...watched];
  now.forEach(({ seen }) => {
    seen([{ isIntersecting }]);
  });
};
beforeEach(() => {
  watched.length = 0;
  Object.assign(globalThis, {
    IntersectionObserver: class {
      private readonly seen: Seen;
      constructor(seen: Seen) {
        this.seen = seen;
      }
      observe(el: Element): void {
        watched.push({ seen: this.seen, el });
      }
      disconnect(): void {
        const at = watched.findIndex(({ seen }) => seen === this.seen);
        if (at !== -1) watched.splice(at, 1);
      }
    },
  });
});
afterEach(() => render(null, document.body));

const draw = async (view: ComponentChildren): Promise<void> => {
  render(view, document.body);
  await flush(60);
};
const all = (selector: string): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>(selector),
];
const items = (count: number): Item[] =>
  Array.from({ length: count }, (_, i) => ({ id: `Item ${String(i + 1)}` }));
const list = (props: Partial<ListProps<Item>>): ComponentChildren =>
  jsx(ui.List<Item>, { label: 'Items', items: items(2), children: ({ id }) => id, ...props });
const button = (name: string): HTMLElement | undefined =>
  all('button').find((el) => el.textContent === name);
const said = (): string => get('[role="status"]:last-child').textContent;

describe('a list', () => {
  test('is a named list of its items, with nothing at the end by itself', async () => {
    await draw(list({}));
    expect(get('ul').getAttribute('aria-label')).toBe('Items');
    expect(all('li').map((el) => el.textContent)).toEqual(['Item 1', 'Item 2']);
    expect(watched).toEqual([]);
    expect(all('button')).toEqual([]);
    expect(get('ul').parentElement?.hasAttribute('aria-busy')).toBe(false);
  });
  test('asks for more when its end comes into sight, once for each part', async () => {
    const onLoadMore = mock((): void => undefined);
    await draw(list({ onLoadMore }));
    expect(watched).toHaveLength(1);
    sight(false);
    expect(onLoadMore).toHaveBeenCalledTimes(0);
    sight(true);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    // While more is coming, it does not ask again
    await draw(list({ onLoadMore, loading: true }));
    expect(watched).toEqual([]);
    expect(get('ul').parentElement?.getAttribute('aria-busy')).toBe('true');
    expect(said()).toBe('Loading');
    // The part has come: it says how many, and watches the new end
    await draw(list({ onLoadMore, items: items(5) }));
    expect(said()).toBe('3 more');
    expect(watched).toHaveLength(1);
    sight(true);
    expect(onLoadMore).toHaveBeenCalledTimes(2);
    // No more: nothing is watched, and it says so
    await draw(list({ items: items(5), noMore: 'That is all' }));
    expect(watched).toEqual([]);
    expect(document.body.textContent).toContain('That is all');
  });
  test('with a button, more comes only when it is pressed, and the button stays', async () => {
    const onLoadMore = mock((): void => undefined);
    await draw(list({ onLoadMore, more: 'button' }));
    expect(watched).toEqual([]);
    const more = button('Load more');
    more?.click();
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    await draw(list({ onLoadMore, more: 'button', loading: 'Getting orders' }));
    expect(button('Load more')).toBe(more);
    expect(more?.getAttribute('aria-busy')).toBe('true');
    expect(said()).toBe('Getting orders');
    more?.click();
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });
  test('an error keeps the items, stops asking, and offers to try again', async () => {
    const onLoadMore = mock((): void => undefined);
    const onRetry = mock((): void => undefined);
    await draw(list({ onLoadMore, error: 'It failed.' }));
    expect(watched).toEqual([]);
    expect(all('li')).toHaveLength(2);
    expect(get('[role="status"]').textContent).toBe('It failed.');
    expect(all('button')).toEqual([]);
    await draw(list({ onLoadMore, onRetry, error: 'It failed.' }));
    button('Try again')?.click();
    await flush(60);
    expect(onRetry).toHaveBeenCalledTimes(1);
    // What fails after the user asked is said at once
    expect(get('[role="alert"]').textContent).toContain('It failed.');
  });
  test('with no items: shapes while they load, else the error, else what is empty', async () => {
    await draw(list({ items: [], loading: true, empty: 'Nothing' }));
    expect(all('[aria-hidden="true"]').length).toBeGreaterThan(2);
    expect(document.body.textContent).not.toContain('Nothing');
    await draw(list({ items: [], error: 'It failed.', empty: 'Nothing' }));
    expect(document.body.textContent).toContain('It failed.');
    expect(document.body.textContent).not.toContain('Nothing');
    await draw(list({ items: [], empty: 'Nothing', onLoadMore: mock((): void => undefined) }));
    expect(document.body.textContent).toContain('Nothing');
    expect(watched).toEqual([]);
  });
});

describe('a table and a long list', () => {
  type Row = { id: string };
  const columns = [{ id: 'name', title: 'Name', cell: ({ id }: Row) => id }];
  test('a table asks for more as a list does, and waits with what is empty', async () => {
    const onLoadMore = mock((): void => undefined);
    await draw(jsx(ui.DataTable<Row>, { label: 'Rows', columns, rows: items(2), onLoadMore }));
    sight(true);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    const waiting = { label: 'Rows', columns, rows: [], loading: true, empty: 'Nothing' };
    await draw(jsx(ui.DataTable<Row>, waiting));
    expect(document.body.textContent).not.toContain('Nothing');
    expect(get('table').parentElement?.parentElement?.getAttribute('aria-busy')).toBe('true');
  });
  test('a long list asks for more at its end', async () => {
    const onLoadMore = mock((): void => undefined);
    const props = { label: 'Lines', items: items(30), itemHeight: 20, height: 100 };
    await draw(jsx(ui.VirtualList<Item>, { ...props, onLoadMore, children: ({ id }) => id }));
    sight(true);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    expect(watched[0]?.el.closest('[role="region"]')).not.toBeNull();
  });
  test('the words are there in Japanese and Chinese', () => {
    [ja, zhHans].forEach((words) => {
      expect(words.loading).not.toBe(en.loading);
      expect(words.loadMore).not.toBe(en.loadMore);
      expect(words.retry).not.toBe(en.retry);
    });
  });
});
