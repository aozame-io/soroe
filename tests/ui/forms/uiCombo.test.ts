/** Finding by typing: the combobox, the one for several, and the command palette. */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import type { ComponentChildren } from '#preact';

import type { Command } from '../../../packages/ui/jsx/index';
import {
  activeText,
  FIELD,
  get,
  input,
  ITEMS,
  open,
  press,
  standInForPopovers,
  titles,
  type,
} from '../../chooseLists';
import { flush, setupDom, waitFor } from '../../dom';

setupDom();
const { jsx, render } = await import('#preact');
const { useState } = await import('#jsx');
const ui = await import('../../../packages/ui/jsx/index');

beforeEach(standInForPopovers);
afterEach(() => render(null, document.body));
const draw = async (view: ComponentChildren): Promise<void> => {
  render(view, document.body);
  await flush(60);
};

describe('a combobox', () => {
  type Item = (typeof ITEMS)[number];
  const drawOne = async (first?: Item) => {
    const onChange = mock();
    const App = () => {
      const [value, setValue] = useState<Item | undefined>(first);
      return jsx(ui.ComboBox<Item>, {
        ...FIELD,
        'aria-label': 'Country',
        value,
        onChange: (next) => {
          onChange(next?.id);
          setValue(next);
        },
      });
    };
    await draw(jsx(App, {}));
    return onChange;
  };

  test('typing opens and filters, the arrows move, Enter chooses', async () => {
    const onChange = await drawOne();
    expect(open.size).toBe(0);
    await type('euro');
    expect(open.size).toBe(1);
    expect(titles()).toEqual(['ItalyRome', 'France']);
    expect(get('[role="status"]').textContent).toBe('2 found');
    await press(input(), 'Enter'); // the keys are at no item yet
    expect(onChange).not.toHaveBeenCalled();
    await press(input(), 'ArrowDown', 'ArrowDown');
    expect(activeText(input())).toBe('France');
    await press(input(), 'Enter');
    expect(onChange.mock.calls).toEqual([['fr']]);
    expect(input().value).toBe('France');
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(open.size).toBe(0);
  });

  test('Enter of the input method is not a choice', async () => {
    const onChange = await drawOne();
    await press(input(), 'ArrowDown');
    const enter = new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true });
    Object.defineProperty(enter, 'isComposing', { value: true });
    input().dispatchEvent(enter);
    await flush(60);
    expect(onChange).not.toHaveBeenCalled();
    expect(open.size).toBe(1);
  });

  test('Escape and leaving bring the choice back; an empty field is no choice', async () => {
    const onChange = await drawOne(ITEMS[0]);
    await type('zzz');
    expect(titles()).toEqual([]);
    expect(get('[class*="status"]').textContent).toBe('0 found');
    await press(input(), 'Escape');
    expect(input().value).toBe('Japan');
    await type('zzz');
    input().dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    input().dispatchEvent(new FocusEvent('blur'));
    await flush(60);
    expect(input().value).toBe('Japan');
    expect(onChange).not.toHaveBeenCalled();
    await type('');
    expect(onChange.mock.calls).toEqual([[undefined]]);
  });

  test('ArrowUp opens at the end; the button opens and closes', async () => {
    await drawOne();
    await press(input(), 'ArrowUp');
    expect(activeText(input())).toBe('France');
    const button = get('button[aria-label="Open"]');
    button.click();
    await waitFor(() => open.size === 0);
    button.click();
    await waitFor(() => open.size === 1);
    expect(document.activeElement).toBe(input());
    // The Tab key goes on from the field, not into the list that is about to close
    expect(get('[role="listbox"]').tabIndex).toBe(-1);
    // Pressing an item with the mouse leaves the focus in the field
    const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    get('[role="option"]').dispatchEvent(down);
    expect(down.defaultPrevented).toBe(true);
    await press(input(), 'Escape');
    await waitFor(() => open.size === 0);
    input().click();
    await waitFor(() => open.size === 1);
  });

  test('items that are found elsewhere are shown as they are', async () => {
    const onSearch = mock();
    const props = { ...FIELD, value: undefined, onChange: mock(), onSearch };
    await draw(jsx(ui.ComboBox, { ...props, loading: 'Searching' }));
    await type('zz');
    expect(onSearch.mock.calls).toEqual([['zz']]);
    expect(titles()).toHaveLength(4);
    expect(get('[role="status"]').textContent).toBe('Searching');
    expect(get('[role="listbox"]').getAttribute('aria-busy')).toBe('true');
  });
});

test('a multiple select stays open, and Backspace takes the last one away', async () => {
  const onSearch = mock();
  const App = () => {
    const [value, setValue] = useState(ITEMS.slice(0, 1));
    return jsx(ui.MultiSelect<(typeof ITEMS)[number]>, {
      ...FIELD,
      value,
      onChange: setValue,
      onSearch,
      chosenLabel: 'Chosen',
      removeLabel: (title) => `Remove ${title}`,
    });
  };
  const chosen = () =>
    [...document.querySelectorAll('button[aria-label^="Remove"]')].map((el) =>
      el.getAttribute('aria-label'),
    );
  await draw(jsx(App, {}));
  expect(get('[role="listbox"]').getAttribute('aria-multiselectable')).toBe('true');
  await type('i');
  await press(input(), 'ArrowDown', 'ArrowDown', 'Enter');
  expect(chosen()).toEqual(['Remove Japan', 'Remove Italy']);
  expect(onSearch.mock.calls).toEqual([['i'], ['']]);
  expect(input().value).toBe('');
  expect(open.size).toBe(1);
  await press(input(), 'Enter'); // the same one again
  expect(chosen()).toEqual(['Remove Japan']);
  await press(input(), 'Backspace');
  expect(chosen()).toEqual([]);
  get('[role="option"][aria-disabled]').click();
  get('[role="option"]').click();
  await flush(60);
  expect(chosen()).toEqual(['Remove Japan']);
  get('button[aria-label="Remove Japan"]').click();
  await flush(60);
  expect(chosen()).toEqual([]);
});

test('the command palette runs the best match', async () => {
  const run = mock();
  const commands: Command[] = [];
  ITEMS.forEach((item) => {
    commands.push({ ...item, onRun: () => void run(item.id), keys: 'K' });
  });
  const props = { id: 'c', title: 'Commands', searchLabel: 'Find', countText: FIELD.countText };
  await draw(jsx(ui.CommandPalette, { ...props, commands }));
  const dialog = get('dialog') as HTMLDialogElement;
  dialog.showModal();
  await type('europe');
  expect(activeText(input())).toBe('ItalyRomeK');
  await press(input(), 'ArrowDown', 'Enter');
  expect(run.mock.calls).toEqual([['fr']]);
  expect(dialog.open).toBe(false);
  await flush(60);
  await type('zz');
  expect(get('[role="status"]').textContent).toBe('0 found');
  await press(input(), 'Enter', 'x');
  expect(run).toHaveBeenCalledTimes(1);
});
