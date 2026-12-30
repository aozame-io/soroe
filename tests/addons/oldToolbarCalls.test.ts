/** `toolButton` and `toolMenu` as addons written for 0.0.5 call them (happy-dom). */
// oxlint-disable typescript/no-deprecated -- 非推奨の呼び方が動き続けることの試験
import { afterAll, beforeEach, expect, spyOn, test } from 'bun:test';

import { h, toolButton, toolMenu } from '../../src/manager';
import { setupDom } from '../support/dom';

setupDom();

const warn = spyOn(console, 'warn').mockImplementation(() => undefined);
beforeEach(() => warn.mockClear());
afterAll(() => warn.mockRestore());

const noop = (): void => undefined;
const menu = { icon: 'eye', label: 'Vision', items: [], onToggle: noop } as const;

test('the calls of today draw without a warning', () => {
  toolButton({ icon: 'copy', label: 'Copy', onClick: noop });
  toolMenu(menu, h('p', null, 'Below'));
  expect(warn).not.toHaveBeenCalled();
});

test('the button that `soroe init addon` of 0.0.5 wrote is drawn, with one warning that says what to write', () => {
  let clicks = 0;
  // The call in the MANAGER template of v0.0.5:src/cli/initAddon.ts
  const draw = (active: boolean): HTMLButtonElement =>
    toolButton(
      'outline',
      'Outline elements',
      () => {
        clicks += 1;
      },
      active,
    );
  const el = draw(true);
  expect(el.title).toBe('Outline elements');
  expect(el.getAttribute('aria-label')).toBe('Outline elements');
  expect(el.getAttribute('aria-pressed')).toBe('true');
  expect(el.disabled).toBe(false);
  expect(el.querySelector('svg')?.innerHTML).toContain('<path');
  el.click();
  expect(clicks).toBe(1);
  expect(draw(false).getAttribute('aria-pressed')).toBe('false');
  expect(warn).toHaveBeenCalledTimes(1);
  expect(String(warn.mock.calls[0]?.[0])).toContain('toolButton({ icon, label, onClick');
});

test('the other arguments of the old button keep their meaning', () => {
  const el = toolButton({ svg: '<circle r="3"/>' }, 'Dot', noop, undefined, true);
  expect(el.querySelector('circle')).not.toBeNull();
  expect(el.disabled).toBe(true);
  // 0.0.5 drew a button without `pressed` as one that is off
  expect(el.getAttribute('aria-pressed')).toBe('false');
});

test('the `footer` of a menu is drawn below the list, with one warning', () => {
  const draw = (): HTMLElement =>
    toolMenu({
      ...menu,
      items: [{ id: 'blur', title: 'Blur', checked: false }],
      footer: h('p', null, 'Footer'),
    });
  const body = draw().querySelector('[role="group"]');
  expect(body?.querySelectorAll('input')).toHaveLength(1);
  expect(body?.lastElementChild?.textContent).toBe('Footer');
  draw();
  expect(warn).toHaveBeenCalledTimes(1);
  expect(String(warn.mock.calls[0]?.[0])).toContain('footer');
  expect(toolMenu({ ...menu, footer: null }).querySelector('[role="group"]')?.textContent).toBe('');
});
