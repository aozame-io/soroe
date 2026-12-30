/** Writing styles in the Elements panel (happy-dom). */
import { beforeAll, expect, test } from 'bun:test';

import { flush } from '../../../support/dom';
import { actions, field, key, named, panel, press, show, type } from './panelStage';

beforeAll(async () => {
  panel();
  await press('Active CSS');
  await press('All CSS');
});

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
  field('padding').focus();
  await key(field('padding'), 'Enter');
  expect(document.activeElement).not.toBe(field('padding'));
  // Emptied: as it was
  await type('color', '');
  field('color').blur();
  await press('Undo the change of color');
  expect(actions()).toEqual([
    { type: 'undo', edit: 'edit-1' },
    { type: 'undo', edit: 'edit-1' },
  ]);
});

test('Esc goes back to before the typing, and leaving half a value to the last whole one', async () => {
  const padding = async (value: string): Promise<void> => {
    const line = { prop: 'padding', value, over: false };
    const rule = { id: 'r2', selector: '.a', context: [], source: 'a.css', declarations: [line] };
    await show({ selected: { node: 'n1', name: 'b', size: '', variables: [], rules: [rule] } });
  };
  await padding('1px');
  await type('padding', '2px');
  // The canvas says what the rule has by now
  await padding('2px');
  await type('padding', '3px');
  await padding('3px');
  actions();
  await key(field('padding'), 'Escape');
  expect(actions()).toEqual([{ type: 'setStyle', rule: 'r2', prop: 'padding', value: '1px' }]);
  await padding('1px');
  await type('padding', '24p');
  field('padding').blur();
  await flush();
  expect(field('padding').value).toBe('1px');
  expect(actions()).toEqual([]);
});

test('the rules say what they are of, those from around the element apart', () => {
  const names = [...panel().querySelectorAll('section[aria-label="All CSS"] section[aria-label]')];
  expect(names.map((el) => el.getAttribute('aria-label'))).toEqual([
    'div.a element.style',
    'div.a .a',
    'body body',
  ]);
  expect(panel().querySelectorAll('h3')).toHaveLength(1);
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
  // Esc drops what was typed, also when it is complete
  await press('Add a property to .a');
  await type('Property', 'gap');
  await type('Value', '4px');
  const given = field('Value');
  const escaped = key(given, 'Escape');
  // Browsers say it of a field that is taken away while it has the focus
  given.dispatchEvent(new FocusEvent('blur'));
  await escaped;
  expect(actions()).toEqual([]);
  expect(() => named('Property')).toThrow();
});

test('the table has only what counts, and adds to the element alone', async () => {
  const set = { type: 'setStyle', rule: 'r1', prop: 'gap', value: '4px' };
  await press('All CSS');
  await press('Active CSS');
  const rows = [...panel().querySelectorAll('tbody tr')].map((row) =>
    [row.querySelector('th')?.textContent, row.querySelector('input')?.value].join(' ').trim(),
  );
  // `color` is written over by another rule
  expect(rows).toEqual(['padding 8px 16px', '', 'Inherited from body', 'cursor default']);
  // Where each is from, and more of it on hover
  const where = [...panel().querySelectorAll<HTMLElement>('td[title]')];
  expect(where.map((el) => [el.textContent, el.title])).toEqual([
    ['.a', '@media print a.css'],
    ['body', 'a.css'],
  ]);
  await type('padding', '1px');
  expect(actions()).toEqual([{ type: 'setStyle', rule: 'r2', prop: 'padding', value: '1px' }]);
  await show({
    selected: { node: 'n1', name: 'svg', size: '1 × 1', variables: [], rules: [] },
  });
  // Nothing to add to without a style of its own
  expect(() => named('Add a property to svg')).toThrow();
  await show();
  await press('Add a property to div.a');
  await type('Property', 'gap');
  await type('Value', '4px');
  field('Value').blur();
  await flush();
  expect(actions()).toEqual([set]);
});
