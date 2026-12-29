/** When the description comes up beside the element under the pointer (happy-dom). */
import { afterEach, beforeEach, expect, test } from 'bun:test';

import type { Tip } from '../../../src/addons/devtools/tip';
import { flush, setupDom } from '../../dom';

setupDom('<p>a</p><i>b</i><div data-soroe-inspect><s></s><b>words</b></div>');

let tip: Tip;
let under: Element | null = null;
const at = (selector: string): void => {
  under = document.querySelector(selector);
  document.dispatchEvent(new PointerEvent('pointermove', { clientX: 1, clientY: 1 }));
};
const isShown = (): boolean =>
  document.querySelector<HTMLElement>('[data-soroe-inspect] b')?.style.visibility !== 'hidden';

beforeEach(async () => {
  Object.assign(document, { elementFromPoint: () => under });
  const { createTip } = await import('../../../src/addons/devtools/tip');
  tip = createTip();
  tip.start();
  tip.start();
});
afterEach(() => tip.stop());

test('it waits until the pointer rests on an element', async () => {
  tip.setDelay(60);
  at('p');
  expect(isShown()).toBe(false);
  await flush(35);
  // On the same element: the waiting goes on. On another one it starts again
  at('p');
  at('i');
  await flush(35);
  expect(isShown()).toBe(false);
  await flush(60);
  expect(isShown()).toBe(true);
});

test('it is there at once, or never', async () => {
  tip.setDelay(0);
  at('p');
  expect(isShown()).toBe(true);
  tip.setDelay('off');
  at('i');
  await flush(30);
  expect(isShown()).toBe(false);
});
