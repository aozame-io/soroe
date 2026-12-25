/**
 * The design system's JSX components on the Preact that Soroe carries (`#preact`), as the catalog's
 * own screens use them. packages/ui/tests/jsx.test.ts tries them in a real browser, compiled for each
 * framework. With two copies of Preact on the page, the hooks here would throw.
 */
import { beforeAll, expect, test } from 'bun:test';

import { flush, setupDom } from '../../dom';

setupDom('<div id="root"></div>');

const find = (sel: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(sel);
  if (el === null) throw new Error(`not found: ${sel}`);
  return el;
};
const click = async (sel: string): Promise<void> => {
  find(sel).click();
  await flush();
};
const bar = (): unknown => JSON.parse(find('#bar').textContent);

beforeAll(async () => {
  const { jsx, render, useState } = await import('#preact');
  const { createPage } = await import('../../../packages/ui/tests/fixtures/page');
  render(jsx(createPage(useState), {}), find('#root'));
  await flush();
});

test('fields, switches and buttons report what the user does', async () => {
  const name = find('#name') as HTMLInputElement;
  name.value = 'abc';
  name.dispatchEvent(new Event('input', { bubbles: true }));
  await flush();
  expect(name.getAttribute('aria-invalid')).toBe('true');
  await click('#on');
  await click('#count');
  expect(JSON.parse(find('main > output').textContent)).toEqual({
    name: 'abc',
    on: true,
    clicks: 1,
    closed: false,
  });
});

test('tabs, tools and menus keep what the user chose', async () => {
  await click('[role="tab"]:last-child');
  await click('[aria-label="Grid"]');
  expect(bar()).toMatchObject({ tab: 'b', grid: true });
  expect(find('[aria-label="Grid"]').getAttribute('aria-pressed')).toBe('true');
  expect(find('[aria-label="Hide"]').hasAttribute('aria-pressed')).toBe(false);
  await click('details input[type="checkbox"]');
  expect(bar()).toMatchObject({ hover: true });
});

test('the list of values opens with the keyboard, and stays open while the bar is drawn again', async () => {
  const select = find('[data-tool="Theme"]');
  select.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
  await click('[aria-label="Grid"]');
  expect(find('[data-tool="Theme"]')).toBe(select);
  expect(select.getAttribute('aria-expanded')).toBe('true');
  await click('[role="option"][data-value="dark"]');
  expect(bar()).toMatchObject({ theme: 'dark' });
  expect(document.querySelector('[role="option"][data-value]')).toBeNull();
});

test('a menu closes when something else is pressed', () => {
  const menu = find('details') as HTMLDetailsElement;
  menu.open = true;
  document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
  expect(menu.open).toBe(false);
});
