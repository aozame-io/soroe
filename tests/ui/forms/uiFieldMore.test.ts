/** An icon or a unit in a text field, an icon in a badge, tags with a color, a stack in the middle. */
import { afterEach, describe, expect, test } from 'bun:test';

import { setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const { jsx } = await import('#preact');
const ui = await import('../../../packages/ui/jsx/index');

afterEach(clear);

describe('a text field with something before or after the text', () => {
  const input = (): HTMLInputElement => one('input') as HTMLInputElement;
  test('without either it is the input alone, as before', () => {
    draw(ui.TextField, { 'aria-label': 'Name', className: 'mine' });
    expect(input().className).toBe('soroe-input mine');
    expect(input().parentElement?.matches('.has-more')).toBe(false);
  });
  test('the frame, the look and the place go around all of it; the input keeps what is its own', () => {
    draw(ui.TextField, {
      'aria-label': 'Weight in kilograms',
      name: 'weight',
      after: 'kg',
      size: 's' as const,
      className: 'mine',
    });
    const frame = one('.has-more');
    expect(frame.tagName).toBe('SPAN');
    expect(['soroe-input', 'is-s', 'mine'].every((c) => frame.classList.contains(c))).toBe(true);
    expect([input().className, input().name, input().type]).toEqual([
      'soroe-within',
      'weight',
      'text',
    ]);
    expect(input().getAttribute('aria-label')).toBe('Weight in kilograms');
    expect(all('.soroe-more').map((more) => more.textContent)).toEqual(['kg']);
  });
  test('what is before comes before the input, what is after comes after the place of the focus line', () => {
    draw(ui.TextField, { 'aria-label': 'Price', before: '$', after: jsx('svg', {}) });
    const order = [...one('.has-more').children].map((child) => child.className || child.tagName);
    expect(order).toEqual(['soroe-more', 'soroe-within', 'soroe-ring', 'soroe-more']);
    expect(one('.soroe-more').textContent).toBe('$');
  });
  test('an unusable value and a field that is off show on the frame, and are said on the input', () => {
    draw(ui.TextField, { 'aria-label': 'Price', before: '$', invalid: true, disabled: true });
    const frame = one('.has-more');
    expect([frame.classList.contains('is-invalid'), frame.classList.contains('is-off')]).toEqual([
      true,
      true,
    ]);
    expect([input().getAttribute('aria-invalid'), input().disabled]).toEqual(['true', true]);
  });
  test('a press on the unit goes to the field', () => {
    draw(ui.TextField, { 'aria-label': 'Weight', after: 'kg' });
    one('.soroe-more').click();
    expect(document.activeElement).toBe(input());
  });
  test("a press on a button in it is the button's own", () => {
    draw(ui.TextField, { 'aria-label': 'Weight', after: jsx('button', { type: 'button' }, 'kg') });
    one('button').click();
    expect(document.activeElement).not.toBe(input());
  });
  test('a press that comes from no element does nothing', () => {
    draw(ui.TextField, { 'aria-label': 'Weight', after: 'kg' });
    const press = new Event('click', { bubbles: true });
    Object.defineProperty(press, 'target', { value: null });
    expect(() => one('.has-more').dispatchEvent(press)).not.toThrow();
    expect(document.activeElement).not.toBe(input());
  });
  test('the fields that have their own things in them take neither', () => {
    draw(ui.SearchField, { 'aria-label': 'Search' });
    expect(all('.has-more')).toEqual([]);
  });
});

describe('a badge with an icon', () => {
  test('the icon comes before the words', () => {
    draw(ui.Badge, { tone: 'success' as const, icon: jsx('svg', {}), children: 'Pass' });
    const badge = one('.soroe-badge');
    expect(badge.classList.contains('has-icon')).toBe(true);
    expect([badge.firstElementChild?.tagName.toLowerCase(), badge.textContent]).toEqual([
      'svg',
      'Pass',
    ]);
  });
  test('without one it is as before', () => {
    draw(ui.Badge, { children: 'Pass' });
    expect(one('.soroe-badge').className).toBe('soroe-badge');
  });
});

describe('tags with a color', () => {
  test('only the items with a tone other than neutral get one', () => {
    const items = [
      { id: 'bug', title: 'bug', tone: 'danger' as const },
      { id: 'later', title: 'later', tone: 'neutral' as const },
      { id: 'docs', title: 'docs' },
    ];
    draw(ui.Tags, { label: 'Labels', items });
    expect(all('li').map((tag) => tag.className)).toEqual([
      'soroe-tag is-danger',
      'soroe-tag',
      'soroe-tag',
    ]);
  });
});

describe('a stack in a row', () => {
  test('can hold what is in it in the middle', () => {
    draw(ui.Stack, { row: true, align: 'center' as const, children: 'a' });
    expect(one('.soroe-stack').className).toBe('soroe-stack is-row is-center');
  });
});
