/** The helpers that the design system's elements are made with (packages/ui/src/dom.ts). */
import { expect, test } from 'bun:test';

import { setupDom } from '../../dom';

setupDom();
const { h, hasClass, toggleClass } = await import('#ui');

test('content that is not there is left out, and the rest is text or an element', () => {
  const el = h('p', null, null, undefined, false, 0, '', ['a', [h('b', null, 'c'), null]]);
  expect(el.innerHTML).toBe('0a<b>c</b>');
});

test('attributes: what is on is empty, what is off is not there', () => {
  const el = h('p', {
    id: 'x',
    hidden: true,
    title: false,
    lang: null,
    dir: undefined,
    tabindex: 0,
  });
  expect(el.outerHTML).toBe('<p id="x" hidden="" tabindex="0"></p>');
});

test('the state of a field is set, not only the attribute it starts with', () => {
  const box = h('input', { type: 'checkbox', checked: true });
  expect([box.checked, box.hasAttribute('checked')]).toEqual([true, false]);
  const [a, b] = [
    h('option', { value: 'a' }, 'A'),
    h('option', { value: 'b', selected: true }, 'B'),
  ];
  expect([h('select', null, a, b).value, b.hasAttribute('selected')]).toEqual(['b', false]);
  expect(h('textarea', { value: 'text' }).value).toBe('text');
  // only fields have such a state
  expect(h('li', { value: 3 }).getAttribute('value')).toBe('3');
});

test('a class that the module does not have changes nothing', () => {
  const el = h('p', { class: 'a' });
  toggleClass(el, undefined, true);
  expect([el.className, hasClass(el, undefined)]).toEqual(['a', false]);
  toggleClass(el, 'b', true);
  expect([el.className, hasClass(el, 'b')]).toEqual(['a b', true]);
});
