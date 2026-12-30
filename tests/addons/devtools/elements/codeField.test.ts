/** The field in the middle of a line of code: its list, and the keys and words that go through it (happy-dom). */
import { afterEach, beforeAll, expect, test } from 'bun:test';

import type { CodeField } from '../../../../src/ui/addons/devtools/elements/codeField';
import { flush, setupDom } from '../../../support/dom';
import { all, clear, draw, one } from '../../../support/stage';

setupDom('<div id="app"></div>');

let component: typeof CodeField;
beforeAll(async () => {
  ({ CodeField: component } =
    await import('../../../../src/ui/addons/devtools/elements/codeField'));
});
afterEach(clear);

const written: [string, boolean][] = [];
const keys: string[] = [];
const drawField = (): HTMLInputElement => {
  written.length = 0;
  keys.length = 0;
  draw(component, {
    label: 'color',
    value: 'red',
    options: () => ['red', 'tan'],
    invalid: false,
    onInput: (value: string, composing: boolean) => {
      written.push([value, composing]);
    },
    onKeyDown: ({ key }: KeyboardEvent) => {
      keys.push(key);
    },
  });
  const el = one('input');
  if (!(el instanceof HTMLInputElement)) throw new Error('no field');
  return el;
};
const press = (el: Element, key: string, more: KeyboardEventInit = {}): void => {
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...more }));
};

test('the list is always there, and has something in it only while the field is written in', async () => {
  const el = drawField();
  const options = (): string[] => all('datalist option').map((option) => option.textContent);
  // Chrome 161 crashes when the list itself comes with the focus
  expect(one('datalist').id).toBe(el.getAttribute('list') ?? '-');
  expect(options()).toEqual([]);
  el.focus();
  await flush();
  expect(options()).toEqual(['red', 'tan']);
  expect([el.selectionStart, el.selectionEnd]).toEqual([0, 3]);
  el.blur();
  await flush();
  expect(options()).toEqual([]);
});

test('what is typed is no shortcut of the catalog', () => {
  const heard: string[] = [];
  const hear = ({ key }: KeyboardEvent): void => {
    heard.push(key);
  };
  document.addEventListener('keydown', hear);
  press(drawField(), 's');
  document.removeEventListener('keydown', hear);
  expect(keys).toEqual(['s']);
  expect(heard).toEqual([]);
});

test('the keys that make Japanese words are not for the field; the word is, once it is made', async () => {
  const el = drawField();
  press(el, 'Enter', { isComposing: true });
  el.value = '赤';
  el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '赤' }));
  // Safari: the Enter that ended it comes right after
  press(el, 'Enter');
  expect(keys).toEqual([]);
  expect(written).toEqual([['赤', false]]);
  await Bun.sleep(30);
  press(el, 'Enter');
  expect(keys).toEqual(['Enter']);
});
