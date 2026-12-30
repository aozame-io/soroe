/** Controls of args without a value: Storybook's "Set boolean" buttons, and the range (happy-dom). */
import { describe, expect, test } from 'bun:test';

import type { ArgType } from '../../../src/shared/types';
import { controlFor } from '../../../src/ui/controls/controlInputs';
import { setupDom } from '../../support/dom';

setupDom();

function control(at: ArgType, value: unknown): { el: HTMLElement; sets: unknown[] } {
  const sets: unknown[] = [];
  const cell = document.createElement('div');
  document.body.replaceChildren(cell);
  cell.append(
    controlFor('flag', at, value, (v) => {
      sets.push(v);
    }),
  );
  return { el: cell, sets };
}

describe('an arg without a value', () => {
  const cases: [ArgType, string, unknown, string][] = [
    [{ control: 'boolean' }, 'Set boolean', false, 'input[role=switch]'],
    [{ control: 'number' }, 'Set number', 0, 'input[type=number]'],
    [{ control: 'object' }, 'Set object', {}, 'button[aria-expanded]'],
    [{ control: 'object', type: { name: 'array' } }, 'Set array', [], 'button[aria-expanded]'],
    [{ control: 'object', type: 'array' }, 'Set array', [], 'button[aria-expanded]'],
  ];
  test.each(cases)('%j has a "%s" button', (at, words, first, field) => {
    const { el, sets } = control(at, undefined);
    const button = el.querySelector('button');
    expect(button?.textContent).toBe(words);
    expect(button?.getAttribute('aria-label')).toBe(`${words}: flag`);
    expect(el.querySelector(field)).toBeNull();
    button?.click();
    expect(sets).toEqual([first]);
    // The input takes the button's place, with the first value, and the focus
    expect(el.querySelector('[id^="set-"]')).toBeNull();
    expect(el.querySelector(field)).not.toBeNull();
    expect(document.activeElement).toBe(el.querySelector(field));
  });

  test('false, 0 and {} are values: they get the input', () => {
    expect(control({ control: 'boolean' }, false).el.querySelector('button')).toBeNull();
    expect(control({ control: 'number' }, 0).el.querySelector('input')?.value).toBe('0');
    expect(
      control({ control: 'object' }, {}).el.querySelector('button[aria-expanded]')?.textContent,
    ).toBe('flag : {');
    // null is a value as well (Storybook shows the input)
    expect(control({ control: 'boolean' }, null).el.querySelector('button')).toBeNull();
  });

  test('a string without a value: "Set string" gives it the empty string', () => {
    const { el, sets } = control({ control: 'text' }, undefined);
    expect(el.querySelector('button')?.textContent).toBe('Set string');
    expect(el.querySelector('input')).toBeNull();
    el.querySelector('button')?.click();
    expect(sets).toEqual(['']);
    expect(el.querySelector('input')?.value).toBe('');
    // The empty string is a value: no button
    expect(control({ control: 'text' }, '').el.querySelector('button')).toBeNull();
  });

  test('other controls have no such button', () => {
    expect(
      control({ control: 'select', options: ['a'] }, undefined).el.querySelector('button'),
    ).toBeNull();
    expect(control({ control: 'color' }, undefined).el.querySelector('input')).not.toBeNull();
  });

  test('table.readonly: the button cannot be pressed', () => {
    const { el } = control({ control: 'boolean', table: { readonly: true } }, undefined);
    expect(el.querySelector('button')?.disabled).toBe(true);
  });

  test('a range starts at its minimum and shows -- for the number', () => {
    const { el, sets } = control({ control: { type: 'range', min: 10, max: 50 } }, undefined);
    const input = el.querySelector('input');
    expect(input?.value).toBe('10');
    expect(el.querySelector('output')?.textContent).toBe('--');
    if (input) input.value = '20';
    input?.dispatchEvent(new Event('input', { bubbles: true }));
    expect(sets).toEqual([20]);
    expect(el.querySelector('output')?.textContent).toBe('20');
    expect(control({ control: 'range' }, undefined).el.querySelector('input')?.value).toBe('0');
    expect(control({ control: 'range' }, 7).el.querySelector('output')?.textContent).toBe('7');
  });
});
