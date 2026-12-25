/**
 * Loading and failing inside a component: `Loading`, `LoadError`, and the `loading`, `error`,
 * `onRetry` and `empty` that the components to choose from and the grid share.
 */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import type { ComponentChildren } from '#preact';

import {
  FIELD,
  get,
  input,
  ITEMS,
  press,
  standInForPopovers,
  titles,
  type,
} from '../../chooseLists';
import { flush, setupDom } from '../../dom';

setupDom();
const { jsx, render } = await import('#preact');
const ui = await import('../../../packages/ui/jsx/index');
const { en, ja, zhHans } = await import('../../../packages/ui/jsx/lib/words');
const { loadState } = await import('../../../packages/ui/jsx/lib/loadState');

beforeEach(standInForPopovers);
afterEach(() => render(null, document.body));
const draw = async (view: ComponentChildren): Promise<void> => {
  render(view, document.body);
  await flush(60);
};
const texts = (selector: string): (string | null)[] =>
  [...document.querySelectorAll(selector)].map((el) => el.textContent);
const retry = (): HTMLElement =>
  [...document.querySelectorAll('button')].find((b) => b.textContent === 'Try again') ??
  get('button.none');

describe('what a component does with loading, error and onRetry', () => {
  test('nothing given: nothing to show, nothing to say, not busy', () => {
    const state = loadState(en, {});
    expect([state.isFailed, state.isLoading, state.busy, state.said]).toEqual([
      false,
      false,
      undefined,
      null,
    ]);
    expect(loadState(en, { loading: false, error: null }).said).toBeNull();
  });
  test('`true` says the word of the language, a text says itself', () => {
    expect(loadState(en, { loading: true }).said).toBe('Loading');
    expect(loadState(ja, { loading: true }).said).toBe('読み込み中');
    expect(loadState(zhHans, { loading: true }).said).toBe('正在加载');
    expect(loadState(en, { loading: 'Searching' }).said).toBe('Searching');
    expect(loadState(en, { loading: true }).busy).toBe('true');
  });
  test('an error counts before loading, and is not busy', () => {
    const state = loadState(en, { loading: true, error: 'It failed.' });
    expect([state.isFailed, state.isLoading, state.busy, state.said]).toEqual([
      true,
      false,
      undefined,
      'It failed.',
    ]);
  });
});

describe('Loading', () => {
  test('says the word of the language once, in a status, beside a spinner that says nothing', async () => {
    await draw(jsx(ui.Loading, {}));
    expect(texts('[role="status"]')).toEqual(['Loading']);
    expect(get('.soroe-spinner').getAttribute('aria-hidden')).toBe('true');
    expect(get('.soroe-load').classList.contains('is-late')).toBe(true);
  });
  test('its own words replace the word, `now` takes the wait away, `block` centers it', async () => {
    await draw(jsx(ui.Loading, { now: true, block: true, children: 'Loading the orders' }));
    expect(texts('[role="status"]')).toEqual(['Loading the orders']);
    expect(get('.soroe-load').className).toBe('soroe-load is-block');
  });
});

describe('LoadError', () => {
  test('without onRetry there is no button, and it does not interrupt', async () => {
    await draw(jsx(ui.LoadError, { children: 'The members could not be loaded.' }));
    expect(texts('[role="status"]')).toEqual(['The members could not be loaded.']);
    expect(texts('button, [role="alert"]')).toEqual([]);
  });
  test('the button calls onRetry, with the words of the language or its own', async () => {
    const onRetry = mock();
    await draw(jsx(ui.LoadError, { onRetry, alert: true, children: 'It failed.' }));
    expect(texts('[role="alert"]')).toEqual(['It failed.']);
    retry().click();
    expect(onRetry).toHaveBeenCalledTimes(1);
    await draw(jsx(ui.LoadError, { onRetry, retryLabel: 'Once more', children: 'It failed.' }));
    expect(texts('button')).toEqual(['Once more']);
  });
});

describe('a list box', () => {
  const LIST = { label: 'Countries', selected: [], onSelect: mock(), empty: 'No countries yet' };
  test('with no items, `empty` shows; while loading or failed it does not', async () => {
    await draw(jsx(ui.ListBox, { ...LIST, items: [] }));
    expect(get('.soroe-list-box').textContent).toBe('No countries yet');
    await draw(jsx(ui.ListBox, { ...LIST, items: [], loading: true }));
    expect(get('.soroe-list-box').textContent).toBe('LoadingLoading');
    expect(texts('[role="status"]')).toEqual(['Loading']);
    expect(get('[role="listbox"]').getAttribute('aria-busy')).toBe('true');
    await draw(jsx(ui.ListBox, { ...LIST, items: [], error: 'It failed.' }));
    expect(texts('[role="status"]')).toEqual(['It failed.']);
    expect(get('.soroe-list-box').textContent).not.toContain('No countries yet');
    expect(get('[role="listbox"]').hasAttribute('aria-busy')).toBe(false);
  });
  test('the items that are there stay while more load or fail, and the line follows them', async () => {
    const onRetry = mock();
    await draw(jsx(ui.ListBox, { ...LIST, items: ITEMS, error: 'It failed.', onRetry }));
    expect(titles()).toHaveLength(4);
    const line = get('.soroe-load');
    expect(line.classList.contains('is-block')).toBe(false);
    expect(line.closest('[role="listbox"]')).toBeNull();
    retry().click();
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('a combobox', () => {
  const props = { ...FIELD, 'aria-label': 'Country', value: undefined, onChange: mock() };
  test('`loading` as `true` says the word of the language', async () => {
    await draw(jsx(ui.ComboBox, { ...props, onSearch: mock(), loading: true }));
    await type('j');
    expect(get('[role="status"]').textContent).toBe('Loading');
    expect(titles()).toHaveLength(4);
  });
  test('an error shows in the list, and Enter tries again while nothing is under the arrows', async () => {
    const onRetry = mock();
    const failed = { ...props, items: [], onSearch: mock(), error: 'No answer.', onRetry };
    await draw(jsx(ui.ComboBox, failed));
    await type('j');
    expect(get('[role="status"]').textContent).toBe('No answer.');
    expect(get('.soroe-load').textContent).toBe('No answer.Try again');
    await press(input(), 'Enter');
    expect(onRetry).toHaveBeenCalledTimes(1);
    retry().click();
    expect(onRetry).toHaveBeenCalledTimes(2);
  });
  test('with an item under the arrows, Enter chooses it and does not try again', async () => {
    const onRetry = mock();
    const onChange = mock();
    await draw(jsx(ui.ComboBox, { ...props, onChange, error: 'No answer.', onRetry }));
    await press(input(), 'ArrowDown', 'Enter');
    expect(onRetry).not.toHaveBeenCalled();
    expect(onChange).toHaveBeenCalledTimes(1);
  });
  // `null` is what a `useState` for the error often starts with
  [undefined, null, false, ''].forEach((error) => {
    (['ComboBox', 'MultiSelect'] as const).forEach((name) => {
      test(`without an error (${JSON.stringify(error)}), Enter on nothing in a ${name} is left to the form`, async () => {
        const onRetry = mock();
        const load = { ...props, error, onRetry };
        await draw(
          name === 'ComboBox'
            ? jsx(ui.ComboBox, load)
            : jsx(ui.MultiSelect, { ...load, value: [] }),
        );
        await type('zz');
        const init = { key: 'Enter', bubbles: true, cancelable: true };
        const enter = new KeyboardEvent('keydown', init);
        input().dispatchEvent(enter);
        expect(enter.defaultPrevented).toBe(false);
        expect(onRetry).not.toHaveBeenCalled();
      });
    });
  });
});

describe('a rich select', () => {
  const props = { value: undefined, onChange: mock(), placeholder: 'Choose' };
  const button = (): HTMLElement => get('button[role="combobox"]');
  test('says what is loading only while it is open', async () => {
    await draw(jsx(ui.RichSelect, { ...props, items: [], loading: 'Loading the countries' }));
    expect(get('[role="status"]').textContent).toBe('');
    button().click();
    await flush(60);
    expect(get('[role="status"]').textContent).toBe('Loading the countries');
    expect(get('[role="listbox"]').getAttribute('aria-busy')).toBe('true');
  });
  test('Enter tries again when it failed and there is nothing to choose', async () => {
    const onRetry = mock();
    await draw(jsx(ui.RichSelect, { ...props, items: [], error: 'No answer.', onRetry }));
    await press(button(), 'Enter', 'Enter');
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(get('.soroe-load').textContent).toBe('No answer.Try again');
  });
  test('with items there, Enter chooses as always', async () => {
    const onRetry = mock();
    const onChange = mock();
    await draw(
      jsx(ui.RichSelect, { ...props, onChange, items: ITEMS, error: 'No answer.', onRetry }),
    );
    await press(button(), 'Enter', 'Enter');
    expect(onRetry).not.toHaveBeenCalled();
    expect(onChange).toHaveBeenCalledWith('ja');
  });
});

describe('a command palette', () => {
  const props = { id: 'palette', title: 'Commands', searchLabel: 'Find a command', commands: [] };
  test('says the error in place of "none found", and Enter tries again', async () => {
    const onRetry = mock();
    await draw(jsx(ui.CommandPalette, { ...props, error: 'No answer.', onRetry }));
    expect(get('[role="status"]').textContent).toBe('No answer.');
    expect(texts('.soroe-none')).toEqual([]);
    await press(get('input'), 'Enter');
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
  test('while loading, the list is busy and nothing says "none found"', async () => {
    await draw(jsx(ui.CommandPalette, { ...props, loading: true }));
    expect(get('[role="listbox"]').getAttribute('aria-busy')).toBe('true');
    expect(texts('.soroe-none')).toEqual([]);
    await draw(jsx(ui.CommandPalette, props));
    expect(texts('.soroe-none')).toHaveLength(1);
  });
});

describe('a data grid', () => {
  type Row = { id: string; name: string };
  const grid = {
    label: 'Products',
    columns: [{ id: 'name', title: 'Name', value: ({ name }: Row) => name }],
    onEdit: mock(),
    empty: 'No products yet',
  };
  const ROWS: Row[] = [{ id: 'a', name: 'Coffee' }];
  test('with no rows, one cell over all columns holds `empty`, the line or the error', async () => {
    await draw(jsx(ui.DataGrid<Row>, { ...grid, rows: [] }));
    expect(texts('tbody td')).toEqual(['No products yet']);
    await draw(jsx(ui.DataGrid<Row>, { ...grid, rows: [], loading: true }));
    expect(texts('tbody td')).toEqual(['Loading']);
    expect(get('[role="grid"]').getAttribute('aria-busy')).toBe('true');
    expect(texts('[role="status"]')).toEqual(['Loading']);
  });
  test('the rows that are there stay, and the line is the last row', async () => {
    const onRetry = mock();
    await draw(jsx(ui.DataGrid<Row>, { ...grid, rows: ROWS, error: 'It failed.', onRetry }));
    expect(texts('tbody tr')).toEqual(['Coffee', 'It failed.Try again']);
    retry().click();
    expect(onRetry).toHaveBeenCalledTimes(1);
    await draw(jsx(ui.DataGrid<Row>, { ...grid, rows: ROWS }));
    expect(texts('tbody tr')).toEqual(['Coffee']);
  });
});
