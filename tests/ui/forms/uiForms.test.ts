/** The fields of the library that do more than an `<input>`: what they tell, and what they report. */
import { afterEach, expect, test } from 'bun:test';

import type { ComponentChildren } from '#preact';

import { flush, setupDom } from '../../dom';

setupDom();
const { jsx, render } = await import('#preact');
const ui = await import('../../../packages/ui/jsx/index');

afterEach(() => document.body.replaceChildren());

function draw(view: ComponentChildren): HTMLElement {
  const box = document.createElement('div');
  document.body.append(box);
  render(view, box);
  return box;
}
function find<T extends Element>(box: Element, selector: string, type: new () => T, at = 0): T {
  const el = box.querySelectorAll(selector)[at];
  if (!(el instanceof type)) throw new Error(`no ${selector}`);
  return el;
}
const input = (box: Element, at = 0): HTMLInputElement => find(box, 'input', HTMLInputElement, at);
const click = (box: Element, name: string): void =>
  find(box, `[aria-label="${name}"]`, HTMLElement).click();
const press = (el: Element, key: string): boolean =>
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
const typed = (el: HTMLInputElement, value: string): void => {
  el.value = value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
};

test('a search field is emptied by its button and by Escape, and says so', () => {
  const heard: string[] = [];
  const box = draw(
    jsx(ui.SearchField, {
      clearLabel: 'Clear',
      defaultValue: 'tabs',
      onInput: () => void heard.push(input(box).value),
    }),
  );
  click(box, 'Clear');
  expect([input(box).value, document.activeElement]).toEqual(['', input(box)]);
  // Empty, the key is for the dialog around it
  expect(press(input(box), 'Escape')).toBe(true);
  typed(input(box), 'x');
  expect(press(input(box), 'a')).toBe(true);
  expect(press(input(box), 'Escape')).toBe(false);
  expect(heard).toEqual(['', 'x', '']);
});

test('a password is shown on demand, and not sent to a spelling checker', async () => {
  const box = draw(jsx(ui.PasswordField, { showLabel: 'Show' }));
  expect([input(box).type, input(box).getAttribute('spellcheck')]).toEqual(['password', 'false']);
  click(box, 'Show');
  await flush();
  expect(input(box).type).toBe('text');
  expect(find(box, 'button', HTMLElement).getAttribute('aria-pressed')).toBe('true');
});

test('a code is one field that the browser can fill in', () => {
  const field = input(draw(jsx(ui.CodeField, { length: 4 })));
  expect(field.getAttribute('autocomplete')).toBe('one-time-code');
  expect([field.getAttribute('pattern'), field.maxLength]).toEqual(['[0-9]{4}', 4]);
});

test('the buttons of a number step in its range, and only a change is told', () => {
  let told = 0;
  const box = draw(
    jsx(ui.NumberField, {
      decreaseLabel: 'Less',
      increaseLabel: 'More',
      defaultValue: 1,
      min: 0,
      max: 2,
      onInput: () => {
        told += 1;
      },
    }),
  );
  ['More', 'More', 'Less'].forEach((name) => {
    click(box, name);
  });
  expect([input(box).value, told]).toEqual(['1', 2]);
});

test('a slider says its value with the unit', () => {
  const values: number[] = [];
  const box = draw(
    jsx(ui.Slider, {
      value: 5,
      max: 10,
      format: (n) => `${String(n)} px`,
      onChange: (n) => void values.push(n),
    }),
  );
  expect(input(box).getAttribute('aria-valuetext')).toBe('5 px');
  expect(box.textContent).toBe('5 px');
  typed(input(box), '8');
  expect(values).toEqual([8]);
});

test('one end of a range does not go past the other', () => {
  const values: [number, number][] = [];
  const box = draw(
    jsx(ui.RangeSlider, {
      label: 'Price',
      endLabels: ['From', 'To'],
      value: [60, 80],
      onChange: (value) => void values.push(value),
    }),
  );
  typed(input(box), '90');
  typed(input(box, 1), '10');
  typed(input(box, 1), '70');
  expect(values).toEqual([
    [80, 80],
    [60, 60],
    [60, 70],
  ]);
  expect(input(box).value).toBe('80');
});

test('a slider without a range is at its start', () => {
  const box = draw(jsx(ui.Slider, { value: 3, min: 3, max: 3, onChange: () => undefined }));
  expect(find(box, 'rect:last-child', Element).getAttribute('width')).toBe('0');
});

test('segments are radio buttons of one name, and a toggle says its state', () => {
  const chosen: unknown[] = [];
  const box = draw([
    jsx(ui.SegmentedControl<string>, {
      label: 'Size',
      items: [
        { id: 's', title: 'S' },
        { id: 'm', title: 'M' },
      ],
      selected: 's',
      onSelect: (id) => void chosen.push(id),
    }),
    jsx(ui.ToggleButton, {
      pressed: true,
      onChange: (on) => void chosen.push(on),
      children: 'Bold',
    }),
  ]);
  expect(input(box).name).toBe(input(box, 1).name);
  expect([input(box).checked, input(box, 1).checked]).toEqual([true, false]);
  input(box, 1).click();
  const toggle = find(box, 'button', HTMLElement);
  expect(toggle.getAttribute('aria-pressed')).toBe('true');
  toggle.click();
  expect(chosen).toEqual(['m', false]);
});

test('a fieldset is described by its hint and its error, when there is one', () => {
  const described = (more: { hint?: string; error?: string }): string[] => {
    const box = draw(jsx(ui.Fieldset, { legend: 'Period', children: null, ...more }));
    const ids = find(box, 'fieldset', HTMLElement).getAttribute('aria-describedby') ?? '';
    return ids
      .split(' ')
      .filter((id) => id !== '')
      .map((id) => box.querySelector(`[id="${id}"]`)?.textContent ?? '');
  };
  expect(described({})).toEqual([]);
  expect(described({ hint: 'Short', error: 'Wrong' })).toEqual(['Short', 'Wrong']);
});

test('files are chosen with the button of the browser', () => {
  expect(input(draw(jsx(ui.FileField, { accept: 'image/png' }))).type).toBe('file');
});

test('the strength of a password is steps to see and words to hear', () => {
  const steps = (box: Element): number => box.querySelectorAll('.is-on').length;
  const weak = draw(jsx(ui.PasswordStrength, { score: 1, text: 'Weak.' }));
  expect([steps(weak), weak.querySelector('[role="status"]')?.textContent]).toEqual([1, 'Weak.']);
  expect(weak.querySelector('.is-weak [aria-hidden="true"]')).not.toBeNull();
  expect(steps(draw(jsx(ui.PasswordStrength, { score: 4, text: 'Strong.' })))).toBe(4);
  const none = draw(jsx(ui.PasswordStrength, { score: 0, text: '' }));
  // The element that speaks is there before there is anything to say
  expect([steps(none), none.querySelector('[role="status"]')?.textContent]).toEqual([0, '']);
  expect(none.firstElementChild?.className).toBe('soroe-strength');
});

test('a separator with a word is not a line that hides the word from screen readers', () => {
  const box = draw([jsx(ui.Separator, {}), jsx(ui.Separator, { children: 'or' })]);
  expect(box.querySelectorAll('hr')).toHaveLength(1);
  const worded = find(box, '.soroe-worded', HTMLElement);
  expect([worded.textContent, worded.getAttribute('role')]).toEqual(['or', null]);
});
