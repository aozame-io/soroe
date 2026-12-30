/** The object control as a tree: editing in place, adding, removing, and the JSON text (happy-dom). */
import { beforeEach, describe, expect, test } from 'bun:test';

import type { ArgType } from '../../../src/shared/types';
import { controlFor } from '../../../src/ui/controls/controlInputs';
import {
  addAt,
  getAt,
  parseText,
  removeAt,
  setAt,
  textOf,
} from '../../../src/ui/controls/objectPaths';
import { setupDom } from '../../support/dom';

setupDom();

const USER = { name: 'Ann', age: 3, tags: ['a', 'b'], home: { city: 'Kyoto' } };
const AT: ArgType = { control: 'object' };

let sets: unknown[] = [];
let cell: HTMLElement;
let serial = 0;
let key = '';

/** Draws the control as the table does: again with the new value after each change. */
function draw(value: unknown, at: ArgType = AT): void {
  cell.replaceChildren(
    controlFor(key, at, value, (next) => {
      sets.push(next);
      draw(next, at);
    }),
  );
}

beforeEach(() => {
  sets = [];
  serial += 1;
  // What is open is remembered by control: a name of its own for each test
  key = `user${String(serial)}`;
  cell = document.createElement('div');
  document.body.replaceChildren(cell);
});

const named = (label: string): HTMLElement => {
  const el = cell.querySelector<HTMLElement>(`[aria-label="${label}"]`);
  if (el === null) throw new Error(`no ${label}`);
  return el;
};
const toggles = (): string[] =>
  [...cell.querySelectorAll('button[aria-expanded]')].map((el) => el.textContent);
const press = (el: Element, name: string): void => {
  el.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
};
function type(label: string, text: string, end = 'Enter'): void {
  const field = named(label) as HTMLInputElement;
  field.value = text;
  press(field, end);
}

describe('the object control', () => {
  test('shows the value as a tree, and what is inside can be closed', () => {
    draw(USER);
    expect(toggles()).toEqual([`${key} : {`, 'tags : [', 'home : {']);
    expect(named('Edit name').textContent).toBe('"Ann"');
    expect(named('Edit age').textContent).toBe('3');
    const [, tags] = cell.querySelectorAll<HTMLElement>('button[aria-expanded]');
    tags?.click();
    expect(toggles()).toEqual([`${key} : {`, 'tags : […] 2', 'home : {']);
    expect(cell.querySelector('[aria-label="Edit 0"]')).toBeNull();
    // It stays closed when the table is drawn again
    draw(USER);
    expect(toggles()[1]).toBe('tags : […] 2');
    expect(sets).toEqual([]);
  });

  test('a value is edited in place: JSON where it is JSON, else text', async () => {
    draw(USER);
    named('Edit age').click();
    expect((named('Edit age') as HTMLInputElement).value).toBe('3');
    type('Edit age', '41');
    expect(sets).toEqual([{ ...USER, age: 41 }]);
    expect(named('Edit age').textContent).toBe('41');
    // The table was drawn again: the new button gets the focus the old one had
    await Promise.resolve();
    expect(document.activeElement).toBe(named('Edit age'));
    named('Edit name').click();
    type('Edit name', 'Bea');
    named('Edit city').click();
    type('Edit city', '{"zip":1}');
    expect(sets.at(-1)).toEqual({ ...USER, age: 41, name: 'Bea', home: { city: { zip: 1 } } });
  });

  test('Escape, and leaving the field unchanged, change nothing; leaving it changed applies', () => {
    draw(USER);
    named('Edit age').click();
    type('Edit age', '99', 'Escape');
    expect(named('Edit age').textContent).toBe('3');
    named('Edit age').click();
    named('Edit age').dispatchEvent(new FocusEvent('blur'));
    expect(sets).toEqual([]);
    named('Edit age').click();
    const field = named('Edit age') as HTMLInputElement;
    field.value = '5';
    field.dispatchEvent(new FocusEvent('blur'));
    expect(sets).toEqual([{ ...USER, age: 5 }]);
  });

  test('entries are added to objects and arrays, and removed', () => {
    draw(USER);
    named(`Add a property to ${key}`).click();
    // Without a name nothing is added
    type('Value', 'x');
    expect(sets).toEqual([]);
    (named('Property name') as HTMLInputElement).value = 'city';
    type('Value', 'Tokyo');
    expect(sets).toEqual([{ ...USER, city: 'Tokyo' }]);
    expect(cell.querySelector('[aria-label="Value"]')).toBeNull();
    named('Add an item to tags').click();
    type('Value', '');
    expect(sets.at(-1)).toEqual({ ...USER, city: 'Tokyo', tags: ['a', 'b', null] });
    named('Remove 0').click();
    named('Remove home').click();
    expect(sets.at(-1)).toEqual({ name: 'Ann', age: 3, tags: ['b', null], city: 'Tokyo' });
    // The top has no button that removes it: the row's reset button is for that
    expect(cell.querySelector(`[aria-label="Remove ${key}"]`)).toBeNull();
  });

  test('the form that adds can be given up, by its button or with Escape', () => {
    draw(USER);
    named(`Add a property to ${key}`).click();
    cell.querySelector<HTMLElement>('[aria-label="New entry"] button:last-of-type')?.click();
    expect(cell.querySelector('[aria-label="New entry"]')).toBeNull();
    named('Add an item to tags').click();
    expect(cell.querySelector('[aria-label="Property name"]')).toBeNull();
    press(named('Value'), 'Escape');
    expect(cell.querySelector('[aria-label="New entry"]')).toBeNull();
    named('Add an item to tags').click();
    (named('Value') as HTMLInputElement).value = '7';
    cell.querySelector<HTMLElement>('[aria-label="New entry"] button')?.click();
    expect(sets).toEqual([{ ...USER, tags: ['a', 'b', 7] }]);
  });

  test('the button switches to the JSON text and back; a plain value has only the text', () => {
    draw(USER);
    const mode = (): HTMLElement => named(`Edit ${key} as JSON`);
    expect(mode().getAttribute('aria-pressed')).toBe('false');
    mode().click();
    expect(mode().getAttribute('aria-pressed')).toBe('true');
    const area = cell.querySelector('textarea');
    expect(JSON.parse(area?.value ?? '')).toEqual(USER);
    expect(toggles()).toEqual([]);
    mode().click();
    expect(toggles()).toHaveLength(3);
    draw('text');
    expect(cell.querySelector('textarea')?.value).toBe('"text"');
    expect(cell.querySelector('button')).toBeNull();
  });

  test('table.readonly: nothing can be pressed', () => {
    draw(USER, { control: 'object', table: { readonly: true } });
    const buttons = [...cell.querySelectorAll('button')];
    expect(buttons.length).toBeGreaterThan(5);
    expect(buttons.every((button) => button.disabled)).toBe(true);
  });
});

describe('changes inside an arg', () => {
  test('set, remove and add leave the arg they were given as it was', () => {
    const before = structuredClone(USER);
    expect(setAt(USER, ['home', 'city'], 'Nara')).toEqual({ ...USER, home: { city: 'Nara' } });
    expect(setAt(USER, ['tags', 1], 'z')).toEqual({ ...USER, tags: ['a', 'z'] });
    expect(setAt(USER, [], 5)).toBe(5);
    expect(removeAt(USER, ['tags', 0])).toEqual({ ...USER, tags: ['b'] });
    expect(removeAt(USER, ['home', 'city'])).toEqual({ ...USER, home: {} });
    expect(removeAt(USER, [])).toBe(USER);
    expect(addAt(USER, ['tags'], '', 'c')).toEqual({ ...USER, tags: ['a', 'b', 'c'] });
    expect(addAt(USER, ['home'], 'zip', 1)).toEqual({ ...USER, home: { city: 'Kyoto', zip: 1 } });
    expect(USER).toEqual(before);
  });

  test('a path that leads nowhere', () => {
    expect(getAt(USER, ['home', 'city'])).toBe('Kyoto');
    expect(getAt(USER, ['tags', 1])).toBe('b');
    expect(getAt(USER, ['nope', 'deeper'])).toBeUndefined();
    expect(getAt(USER, ['tags', 'name'])).toBeUndefined();
    expect(setAt('text', ['a'], 1)).toEqual({ a: 1 });
    expect(setAt(['x'], ['a'], 1)).toEqual(['x']);
    expect(removeAt('text', ['a'])).toBe('text');
  });

  test('typed text', () => {
    expect(parseText('41')).toBe(41);
    expect(parseText('true')).toBe(true);
    expect(parseText('null')).toBeNull();
    expect(parseText('"41"')).toBe('41');
    expect(parseText('[1]')).toEqual([1]);
    expect(parseText('Ann')).toBe('Ann');
    expect(parseText('{oops')).toBe('{oops');
    expect(textOf(undefined)).toBe('undefined');
    expect(textOf('Ann')).toBe('"Ann"');
    expect(parseText(textOf({ a: [1, 'x'] }))).toEqual({ a: [1, 'x'] });
  });
});
