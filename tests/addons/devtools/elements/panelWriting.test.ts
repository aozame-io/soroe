/** Writing styles in the Elements panel (happy-dom). */
import { expect, test } from 'bun:test';

import { flush } from '../../../dom';
import { actions, field, key, named, press, type } from './panelStage';

test('a value is sent while it is typed, once it is one', async () => {
  const set = (value: string) => ({ type: 'setStyle', rule: 'r2', prop: 'padding', value });
  await type('padding', '24p');
  expect(field('padding').getAttribute('aria-invalid')).toBe('true');
  expect(actions()).toEqual([]);
  await type('padding', '24px');
  field('padding').setSelectionRange(1, 1);
  await key(field('padding'), 'ArrowUp');
  await key(field('padding'), 'ArrowDown', { shiftKey: true });
  await key(field('padding'), 'ArrowDown', { altKey: true });
  await key(field('padding'), 'a');
  expect(actions()).toEqual([set('24px'), set('25px'), set('15px'), set('14.9px')]);
  await key(field('padding'), 'Escape');
  expect(actions()).toEqual([set('8px 16px')]);
  expect(field('padding').value).toBe('8px 16px');
  await key(field('padding'), 'Enter');
  // Emptied: as it was
  await type('color', '');
  field('color').blur();
  await press('Undo the change of color');
  expect(actions()).toEqual([
    { type: 'undo', edit: 'edit-1' },
    { type: 'undo', edit: 'edit-1' },
  ]);
});

test('properties are added one after the other, or pasted', async () => {
  const set = (prop: string, value: string) => ({ type: 'setStyle', rule: 'r2', prop, value });
  await press('Add a property to .a');
  expect(document.activeElement).toBe(field('Property'));
  await key(field('Property'), 'Enter');
  await type('Property', ' Gap');
  await key(field('Property'), ':');
  expect(document.activeElement).toBe(field('Value'));
  await type('Value', 'wrong');
  expect(field('Value').getAttribute('aria-invalid')).toBe('true');
  await key(field('Value'), 'Enter');
  await type('Value', '4px');
  await key(field('Value'), 'Enter');
  expect(document.activeElement).toBe(field('Property'));
  await type('Property', '--mine');
  await type('Value', 'x');
  field('Value').blur();
  await flush();
  expect(actions()).toEqual([set('gap', '4px'), set('--mine', 'x')]);
  expect(() => named('Property')).toThrow();

  await press('Add a property to .a');
  const paste = new Event('paste', { bubbles: true, cancelable: true });
  Object.assign(paste, {
    clipboardData: { getData: () => '/* a */ color: red;\n  background: url(a;b); nothing' },
  });
  field('Property').dispatchEvent(paste);
  await flush();
  expect(actions()).toEqual([set('color', 'red'), set('background', 'url(a;b)')]);
  expect(() => named('Property')).toThrow();
  await press('Add a property to .a');
  await key(field('Value'), 'Escape');
  expect(() => named('Property')).toThrow();
});
