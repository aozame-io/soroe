/**
 * Putting the page back between the stories of `soroe test` (src/client/preview/recorder.ts), on
 * happy-dom. The real thing runs in Chrome in tests/runner/storyIsolation.test.ts.
 */
import { expect, spyOn, test } from 'bun:test';

import { keepPage } from '../../src/client/preview/recorder';
import { setupDom } from '../dom';

setupDom('<div id="storybook-root"></div><div id="portal-root"></div>');

test('the first call remembers the page, later calls put it back', () => {
  localStorage.setItem('theme', 'dark');
  const scrolled = spyOn(globalThis, 'scrollTo').mockImplementation(() => {});
  const reset = keepPage();
  reset();
  // nothing is touched by remembering
  expect(document.body.children).toHaveLength(2);
  expect(scrolled).not.toHaveBeenCalled();

  document.body.append(document.createElement('img'), document.createElement('style'));
  localStorage.setItem('cart', '3');
  localStorage.removeItem('theme');
  sessionStorage.setItem('step', '2');
  reset();
  // the image goes, the style sheet stays, as does everything that was there before
  expect([...document.body.children].map((el) => el.id || el.tagName)).toEqual([
    'storybook-root',
    'portal-root',
    'STYLE',
  ]);
  expect([localStorage.length, localStorage.getItem('theme')]).toEqual([1, 'dark']);
  expect(sessionStorage).toHaveLength(0);
  expect(scrolled).toHaveBeenCalledWith(0, 0);
  scrolled.mockRestore();
});

test('a page whose storage is blocked or full is still put back', () => {
  const blocked = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    get: () => {
      throw new DOMException('The operation is insecure.', 'SecurityError');
    },
  });
  localStorage.setItem('theme', 'dark');
  const scrolled = spyOn(globalThis, 'scrollTo').mockImplementation(() => {});
  const reset = keepPage();
  try {
    reset();
    const full = spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
    });
    const left = document.createElement('p');
    document.body.append(left);
    reset();
    expect(left.isConnected).toBe(false);
    full.mockRestore();
  } finally {
    scrolled.mockRestore();
    if (blocked !== undefined) Object.defineProperty(globalThis, 'sessionStorage', blocked);
  }
});
