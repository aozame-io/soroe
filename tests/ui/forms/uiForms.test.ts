/** What a choice of segments and a toggle tell, and what they report. */
import { afterEach, expect, test } from 'bun:test';

import type { ComponentChildren } from '#preact';

import { setupDom } from '../../dom';

setupDom();
const { jsx, render } = await import('#preact');
const ui = await import('../../../packages/ui/jsx/soroe');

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
