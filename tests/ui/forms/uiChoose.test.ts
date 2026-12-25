/** The lists to choose from: what finds an item, and what the keys do. */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import type { ComponentChildren } from '#preact';

import { activeText, get, ITEMS, open, press, standInForPopovers } from '../../chooseLists';
import { flush, setupDom } from '../../dom';

setupDom();
const { jsx, render } = await import('#preact');
const { useState } = await import('#jsx');
const ui = await import('../../../packages/ui/jsx/index');
const { matching, moved, startingWith } = await import('../../../packages/ui/jsx/listNav');
const { createTyped } = await import('../../../packages/ui/jsx/typed');

beforeEach(standInForPopovers);
afterEach(() => render(null, document.body));
const draw = async (view: ComponentChildren): Promise<void> => {
  render(view, document.body);
  await flush(60);
};

describe('finding an item', () => {
  const ids = (text: string): string[] => matching(ITEMS, text).map(({ id }) => id);
  test('every word is in it, in any width and case', () => {
    expect(ids('')).toEqual(['ja', 'in', 'it', 'fr']);
    expect(ids(' ｊＡ ')).toEqual(['ja']);
    expect(ids('ﾆｯﾎﾟﾝ')).toEqual(['ja']);
    expect(ids('europe it')).toEqual(['it']);
    expect(ids('europe japan')).toEqual([]);
  });
  test('the moves skip what is off and go round', () => {
    expect(moved(ITEMS, 'ja', 'next')).toBe('it');
    expect(moved(ITEMS, 'it', 'previous')).toBe('ja');
    expect(moved(ITEMS, 'fr', 'next')).toBe('ja');
    expect(moved(ITEMS, 'ja', 'previous')).toBe('fr');
    expect(moved(ITEMS, undefined, 'next')).toBe('ja');
    expect(moved(ITEMS, undefined, 'last')).toBe('fr');
    expect(moved([], undefined, 'next')).toBeUndefined();
  });
  test('letters lead to a title that starts with them', () => {
    expect(startingWith(ITEMS, 'ja', 'i')).toBe('it');
    expect(startingWith(ITEMS, 'it', 'it')).toBe('it');
    expect(startingWith(ITEMS, 'ja', 'x')).toBeUndefined();
    const typed = createTyped();
    expect(['i', 't', 'a'].map((letter) => typed.add(letter))).toEqual(['i', 'it', 'ita']);
    const same = createTyped();
    expect(['i', 'i'].map((letter) => same.add(letter))).toEqual(['i', 'i']);
    const slow = createTyped(-1);
    expect(['i', 't'].map((letter) => slow.add(letter))).toEqual(['i', 't']);
  });
});

test('a rich select works closed and open, as the one of the browser', async () => {
  const onChange = mock();
  const App = () => {
    const [value, setValue] = useState<string | undefined>(undefined);
    const change = (next: string): void => {
      onChange(next);
      setValue(next);
    };
    return jsx(ui.RichSelect, {
      items: ITEMS,
      value,
      onChange: change,
      name: 'country',
      placeholder: 'Choose',
      invalid: true,
      required: true,
      id: 'country',
    });
  };
  await draw(jsx(App, {}));
  const button = get('button[role="combobox"]');
  expect(button.textContent).toBe('Choose');
  expect(button.getAttribute('aria-invalid')).toBe('true');
  await press(button, 'Escape', 'Tab', 'Shift');
  expect(open.size).toBe(0);
  await press(button, 'ArrowDown', 'ArrowDown', 'Enter');
  expect(button.textContent).toBe('Italy');
  await press(button, 'f'); // opens at France
  expect(activeText(button)).toBe('France');
  await press(button, 'Tab'); // takes it along
  expect(onChange.mock.calls).toEqual([['it'], ['fr']]);
  expect(get('input[name="country"]').getAttribute('value')).toBe('fr');
  await press(button, ' ', 'Home', 'Escape');
  expect(button.textContent).toBe('France');
  button.click();
  await flush(60);
  get('[role="option"]').click();
  await flush(60);
  expect(button.textContent).toBe('Japan');
  button.click();
  await flush(60);
  button.click();
  await flush(60);
  expect(open.size).toBe(0);
  button.click();
  await flush(60);
  button.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
  button.dispatchEvent(new FocusEvent('blur'));
  await flush(60);
  expect(open.size).toBe(0);
});

describe('a list box', () => {
  const drawList = async (multiple: boolean): Promise<() => (string | null)[]> => {
    const App = () => {
      const [selected, setSelected] = useState<string[]>([]);
      const props = { items: ITEMS, selected, onSelect: setSelected, multiple };
      return jsx(ui.ListBox, { label: 'Countries', ...props });
    };
    await draw(jsx(App, {}));
    get('[role="listbox"]').dispatchEvent(new FocusEvent('focus'));
    get('[role="listbox"]').dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    await flush(60);
    return () =>
      [...document.querySelectorAll('[aria-selected="true"]')].map((el) => el.textContent);
  };
  test('one: choosing lets the other go', async () => {
    const selected = await drawList(false);
    const list = get('[role="listbox"]');
    expect(activeText(list)).toBe('Japan');
    await press(list, 'Enter', 'f', ' ', 'Escape');
    expect(selected()).toEqual(['France']);
    get('[role="option"]').click();
    await flush(60);
    expect(selected()).toEqual(['Japan']);
  });
  test('several: Space takes and lets go, Ctrl+A takes all', async () => {
    const selected = await drawList(true);
    const list = get('[role="listbox"]');
    await press(list, ' ', 'End', ' ', 'Home', ' ');
    expect(selected()).toEqual(['France']);
    const all = async (): Promise<void> => {
      list.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', ctrlKey: true, bubbles: true }));
      await flush(60);
    };
    await all();
    expect(selected()).toEqual(['Japan', 'ItalyRome', 'France']);
    await all();
    expect(selected()).toEqual([]);
  });
});
