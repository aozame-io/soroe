/** The line along the top of the window while the app goes to another page. */
import { afterEach, expect, test } from 'bun:test';

import { flush, setupDom } from '../dom';
import { clear, draw, one } from '../stage';

setupDom();
const ui = await import('../../packages/ui/jsx/index');

afterEach(clear);
const said = (): string => one('[role="status"]').textContent;

test('a page that takes a while is said, until it is there', async () => {
  draw(ui.PageProgress, { busy: true });
  await flush(60);
  expect(one('.soroe-line').classList.contains('is-busy')).toBe(true);
  expect(said()).toBe('');
  await Bun.sleep(320);
  await flush();
  expect(said()).toBe('Loading');
  draw(ui.PageProgress, { busy: false });
  await flush(60);
  expect(said()).toBe('');
  expect(one('.soroe-line').classList.contains('is-busy')).toBe(false);
});

test('a quick page is not said', async () => {
  const label = 'Loading the page';
  draw(ui.PageProgress, { busy: true, label });
  await flush();
  draw(ui.PageProgress, { busy: false, label });
  await Bun.sleep(320);
  await flush();
  expect(said()).toBe('');
  draw(ui.PageProgress, { busy: true, label });
  await Bun.sleep(320);
  await flush();
  expect(said()).toBe(label);
});
