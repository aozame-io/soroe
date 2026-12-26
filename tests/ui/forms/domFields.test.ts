import { expect, test } from 'bun:test';

import { setupDom } from '../../dom';

setupDom();

const { choice, choices, h, selectField, setInvalid, switchField, textArea, textField } =
  await import('../../../packages/ui/src/index');

test('fields take attributes and keep their class', () => {
  const text = textField({ value: 'a', 'aria-label': 'Name' });
  expect([text.type, text.value, text.className]).toEqual(['text', 'a', 'soroe-input']);
  expect(textField({ type: 'number' }).type).toBe('number');
  expect(textArea({}, true).className).toBe('soroe-input is-code');
  const select = selectField({ 'aria-label': 'Size' }, h('option', { value: 's' }, 'S'));
  expect(select.options).toHaveLength(1);
});

test('an invalid field says so to screen readers too', () => {
  const field = textField({});
  setInvalid(field, true);
  expect(field.outerHTML).toContain('aria-invalid="true"');
  expect(field.classList.contains('is-invalid')).toBe(true);
  setInvalid(field, false);
  expect(field.hasAttribute('aria-invalid')).toBe(false);
  expect(field.classList.contains('is-invalid')).toBe(false);
});

test('switches and choices report what was picked', () => {
  const got: unknown[] = [];
  const onChange = (checked: boolean): void => void got.push(checked);
  const field = switchField({ label: 'On', checked: false, onChange });
  const on = field.querySelector('input');
  const radio = choice({ type: 'radio', label: 'A', name: 'q', checked: false, onChange });
  const group = choices({ inline: true, role: 'radiogroup', label: 'Q' }, radio);
  document.body.append(field, group);
  on?.click();
  group.querySelector('input')?.click();
  expect(got).toEqual([true, true]);
  expect(on?.getAttribute('role')).toBe('switch');
  expect(group.className).toBe('soroe-options is-inline');
});
