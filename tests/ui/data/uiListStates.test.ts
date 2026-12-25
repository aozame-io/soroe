/** What the lists to choose from show, and the keys that they leave to others. */
import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test';

import type { Command } from '../../../packages/ui/jsx/index';
import { activeText, FIELD, ITEMS, open, standInForPopovers } from '../../chooseLists';
import { setupDom, waitFor } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { Options } = await import('../../../packages/ui/jsx/lib/options');
const { startingWith } = await import('../../../packages/ui/jsx/listNav');
const { byGroup, optionId } = await import('../../../packages/ui/jsx/lib/optionId');
const { showBeside } = await import('../../../packages/ui/jsx/lib/popup');

beforeEach(standInForPopovers);
afterEach(clear);

/** Whether the component took the key, and whether the key went on to what is around it. */
const key = (el: Element, name: string, more: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', {
    key: name,
    bubbles: true,
    cancelable: true,
    ...more,
  });
  const around = mock((_event: Event): void => undefined);
  document.body.addEventListener('keydown', around, { once: true });
  el.dispatchEvent(event);
  document.body.removeEventListener('keydown', around);
  return { isTaken: event.defaultPrevented, wentOn: around.mock.calls.length > 0 };
};
const TAKEN = { isTaken: true, wentOn: false };
const LEFT = { isTaken: false, wentOn: true };

describe('the items', () => {
  const list = { id: 'list', items: ITEMS, selected: ['it'], onChoose: mock() };
  const options = (): HTMLElement[] => all('[role="option"]');
  test('the one at the keys, the chosen ones and those that are off are told apart', () => {
    draw(Options, { ...list, active: 'fr' });
    const only = (is: (el: HTMLElement) => boolean): (string | null)[] =>
      options()
        .filter(is)
        .map((el) => el.textContent);
    expect(only((el) => el.classList.contains('is-active'))).toEqual(['France']);
    expect(only((el) => el.dataset['active'] !== undefined)).toEqual(['France']);
    expect(only((el) => el.getAttribute('aria-disabled') === 'true')).toEqual(['India']);
    expect(only((el) => el.getAttribute('aria-selected') === 'true')).toEqual(['ItalyRome']);
    expect(only((el) => el.querySelector('[class*="check"] svg') !== null)).toEqual(['ItalyRome']);
    expect(only((el) => el.querySelector('small') !== null)).toEqual(['ItalyRome']);
  });
  test('stand in their groups, whose names are read once', () => {
    draw(Options, { ...list, active: undefined });
    const groups = all('[role="group"]');
    expect(groups.map((el) => el.getAttribute('aria-label'))).toEqual(['Asia', 'Europe']);
    expect(groups.map((el) => el.querySelectorAll('[role="option"]').length)).toEqual([2, 2]);
    expect(groups.map((el) => el.firstElementChild?.getAttribute('aria-hidden'))).toEqual([
      'true',
      'true',
    ]);
    draw(Options, { ...list, active: undefined, items: [{ id: 'x', title: 'X' }] });
    expect([all('[role="group"]').length, options().length]).toEqual([0, 1]);
    const loose = [{ id: 'a', title: 'A' }, ...ITEMS.slice(0, 2), { id: 'b', title: 'B' }];
    expect(byGroup(loose).map(([name, own]) => [name, own.length])).toEqual([
      [undefined, 1],
      ['Asia', 2],
      [undefined, 1],
    ]);
  });
  test('only one that is on can be chosen', () => {
    const onChoose = mock();
    draw(Options, { ...list, active: undefined, onChoose });
    options()[1]?.click();
    expect(onChoose).not.toHaveBeenCalled();
    options()[0]?.click();
    expect(onChoose.mock.calls).toEqual([[ITEMS[0]]]);
  });
  test('the one at the keys comes into sight', async () => {
    const seen: (string | null)[] = [];
    const scroll = spyOn(Element.prototype, 'scrollIntoView');
    scroll.mockImplementation(function record(this: Element) {
      seen.push(this.textContent);
    });
    draw(Options, { ...list, active: 'ja' });
    await waitFor(() => seen.length === 1);
    draw(Options, { ...list, active: 'fr' });
    await waitFor(() => seen.length === 2);
    scroll.mockRestore();
    expect(seen).toEqual(['Japan', 'France']);
  });
  test('an item that is not there has no element to point at', () => {
    expect(optionId('list', ITEMS, 'it')).toBe('list-2');
    expect(optionId('list', ITEMS, 'gone')).toBeUndefined();
    expect(optionId('list', ITEMS, undefined)).toBeUndefined();
  });
});

test('letters go round, and more of them may mean the same item', () => {
  const items = ['Berlin', 'Bern', 'Bonn'].map((title) => ({ id: title, title }));
  expect(startingWith(items, 'Berlin', 'b')).toBe('Bern');
  expect(startingWith(items, 'Bonn', 'b')).toBe('Berlin');
  expect(startingWith(items, 'Bern', 'be')).toBe('Bern');
  expect(startingWith(items, undefined, 'be')).toBe('Berlin');
  expect(startingWith(items, undefined, 'b')).toBe('Berlin');
});

describe('a list box', () => {
  const props = { label: 'Countries', items: ITEMS, selected: [] as string[], onSelect: mock() };
  const list = (): HTMLElement => one('[role="listbox"]');
  test('takes the keys that it knows, and leaves shortcuts and others', () => {
    const onSelect = mock();
    draw(ui.ListBox, { ...props, onSelect });
    expect(list().hasAttribute('aria-multiselectable')).toBe(false);
    expect(key(list(), ' ')).toEqual(TAKEN); // else the page scrolls
    expect(onSelect).not.toHaveBeenCalled(); // the keys are at no item yet
    expect(key(list(), 'ArrowDown')).toEqual(TAKEN);
    expect(key(list(), 'Tab')).toEqual(LEFT);
    [{ altKey: true }, { ctrlKey: true }, { metaKey: true }].forEach((more) => {
      expect(key(list(), 'ArrowDown', more)).toEqual(LEFT);
    });
    expect(key(list(), 'a', { ctrlKey: true })).toEqual(LEFT);
    draw(ui.ListBox, { ...props, multiple: true });
    expect(key(list(), 'a', { ctrlKey: true })).toEqual(TAKEN);
    expect(list().getAttribute('aria-multiselectable')).toBe('true');
  });
  test('the keys begin at what is chosen, and stay where they are for the next focus', async () => {
    const focus = (): boolean => list().dispatchEvent(new FocusEvent('focus'));
    draw(ui.ListBox, { ...props, selected: ['it'] });
    focus();
    await waitFor(() => activeText(list()) === 'ItalyRome');
    all('[role="option"]')[3]?.click();
    await waitFor(() => activeText(list()) === 'France');
    focus();
    key(list(), 'ArrowUp');
    await waitFor(() => activeText(list()) !== 'France');
    expect(activeText(list())).toBe('ItalyRome');
  });
});

describe('a rich select', () => {
  const props = { items: ITEMS, value: undefined, onChange: mock(), placeholder: 'Choose' };
  const button = (): HTMLElement => one('button');
  const states = ['aria-invalid', 'aria-required', 'id'];
  test('says what a field says, when it is so', () => {
    draw(ui.RichSelect, props);
    expect(states.map((name) => button().getAttribute(name))).toEqual([null, null, null]);
    expect(button().classList.contains('is-invalid')).toBe(false);
    draw(ui.RichSelect, { ...props, invalid: true, required: true, id: 'country', value: 'it' });
    expect(states.map((name) => button().getAttribute(name))).toEqual(['true', 'true', 'country']);
    expect(button().classList.contains('is-invalid')).toBe(true);
    expect(all('[aria-selected="true"]').map((el) => el.textContent)).toEqual(['ItalyRome']);
  });
  test('Escape closes its list and not the dialog around it, which the next one does', async () => {
    draw(ui.RichSelect, props);
    expect(key(button(), 'Escape')).toEqual(LEFT);
    button().click();
    await waitFor(() => open.size === 1);
    expect(key(button(), 'Escape')).toEqual(TAKEN);
    await waitFor(() => open.size === 0);
  });
});

describe('a combobox', () => {
  const props = { ...FIELD, 'aria-label': 'Country', value: undefined, onChange: mock() };
  const field = () => named('Country') as HTMLInputElement;
  const type = (text: string): void => {
    field().value = text;
    field().dispatchEvent(new Event('input', { bubbles: true }));
  };
  test('is on and has no id of its own, unless it is said', () => {
    draw(ui.ComboBox, props);
    expect([field().disabled, field().hasAttribute('id'), field().value]).toEqual([
      false,
      false,
      '',
    ]);
    draw(ui.ComboBox, { ...props, id: 'country', disabled: true, value: ITEMS[0] });
    expect([field().disabled, field().id, field().value]).toEqual([true, 'country', 'Japan']);
    expect(all('[aria-selected="true"]').map((el) => el.textContent)).toEqual(['Japan']);
  });
  test('says how many there are only while it is open', async () => {
    draw(ui.ComboBox, props);
    expect(one('[role="status"]').textContent).toBe('');
    type('i');
    await waitFor(() => one('[role="status"]').textContent === '3 found');
  });
  test('several: the field shows what is typed', async () => {
    const more = { chosenLabel: 'Chosen', removeLabel: String, value: [], onChange: mock() };
    draw(ui.MultiSelect, { ...FIELD, 'aria-label': 'Country', ...more });
    type('it');
    await waitFor(() => all('[role="option"]').length === 1);
    expect(field().value).toBe('it');
  });
});

describe('the command palette', () => {
  const run = mock();
  const commands: Command[] = [
    { id: 'new', title: 'New file', keys: 'Ctrl N', onRun: () => void run('new') },
    { id: 'close', title: 'Close file', onRun: () => void run('close') },
  ];
  const props = { id: 'c', title: 'Commands', searchLabel: 'Find', countText: FIELD.countText };
  const field = () => named('Find') as HTMLInputElement;
  const none = (): HTMLElement[] => all('[class*="none"]');
  const type = (text: string): void => {
    field().value = text;
    field().dispatchEvent(new Event('input', { bubbles: true }));
  };
  test('shows a shortcut where there is one, and says when nothing was found', async () => {
    draw(ui.CommandPalette, { ...props, commands });
    expect(all('[role="option"]').map((el) => el.querySelectorAll('kbd').length)).toEqual([1, 0]);
    expect(none()).toEqual([]);
    type('zz');
    await waitFor(() => none().length === 1);
    expect(none().map((el) => el.textContent)).toEqual(['0 found']);
    type('close');
    await waitFor(() => none().length === 0);
    expect(all('[role="option"]')).toHaveLength(1);
  });
  test('typing goes back to the best match, and so does opening it again', async () => {
    draw(ui.CommandPalette, { ...props, commands });
    const isAt = (text: string) => waitFor(() => activeText(field()) === text);
    key(field(), 'ArrowDown');
    await isAt('Close file');
    type('file');
    await isAt('New fileCtrl N');
    key(field(), 'ArrowDown');
    await isAt('Close file');
    one('dialog').dispatchEvent(new Event('close'));
    await isAt('New fileCtrl N');
    expect(field().value).toBe('');
  });
  test('Enter for the input method runs nothing, and other keys are left', () => {
    run.mockClear();
    draw(ui.CommandPalette, { ...props, commands });
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true });
    Object.defineProperty(enter, 'isComposing', { value: true });
    field().dispatchEvent(enter);
    expect(key(field(), 'Home')).toEqual(LEFT);
    expect(run).not.toHaveBeenCalled();
    expect(key(field(), 'Enter')).toEqual(TAKEN);
    expect(run.mock.calls).toEqual([['new']]);
  });
});

test('a list is shown as wide as its field, and hides when it is let go', () => {
  const [popup, field] = [document.createElement('div'), document.createElement('div')];
  document.body.append(field, popup);
  Object.defineProperty(field, 'offsetWidth', { value: 240 });
  const scroll = spyOn(Element.prototype, 'scrollIntoView').mockImplementation(() => undefined);
  popup.innerHTML = '<i data-active></i>';
  const letGo = showBeside(popup, field);
  expect([open.has(popup), popup.style.minWidth, scroll.mock.calls.length]).toEqual([
    true,
    '240px',
    1,
  ]);
  scroll.mockRestore();
  popup.style.top = '';
  dispatchEvent(new Event('resize')); // it stays beside the field
  expect(popup.style.top).toBe('6px');
  letGo?.();
  expect(open.has(popup)).toBe(false);
  expect([showBeside(null, field), showBeside(popup, null)]).toEqual([undefined, undefined]);
  field.remove();
  popup.remove();
});
