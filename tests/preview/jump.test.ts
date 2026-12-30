/** Links inside a page move the focus along (WCAG 2.4.3), without motion for those who ask (2.3.3). */
import { afterEach, beforeAll, expect, spyOn, test } from 'bun:test';

import { setLocale, uiLang } from '../../src/ui/common/i18n';
import { jumpTo } from '../../src/ui/common/jump';
import { setupDom } from '../support/dom';

setupDom('<h2 id="there">There</h2><button id="b">B</button>');

const calls: unknown[] = [];
const at = (id: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(`#${id}`);
  if (el === null) throw new Error(`no ${id}`);
  return el;
};

beforeAll(() => {
  Element.prototype.scrollIntoView = (options) => {
    calls.push(options);
  };
});
afterEach(async () => {
  calls.length = 0;
  document.documentElement.lang = '';
  await setLocale('en');
});

test('the focus goes to the target, which Tab alone does not reach', () => {
  jumpTo(at('there'));
  expect(calls).toEqual([{ behavior: 'smooth', block: 'start' }]);
  expect(document.activeElement).toBe(at('there'));
  expect(at('there').getAttribute('tabindex')).toBe('-1');
  jumpTo(at('b'));
  expect(at('b').hasAttribute('tabindex')).toBe(false);
  jumpTo(null);
  expect(document.activeElement).toBe(at('b'));
});

test('with less motion asked for, the page jumps at once', () => {
  const media = spyOn(globalThis, 'matchMedia').mockImplementation(
    (query) => ({ matches: query === '(prefers-reduced-motion: reduce)' }) as MediaQueryList,
  );
  jumpTo(at('there'));
  media.mockRestore();
  expect(calls).toEqual([{ behavior: 'auto', block: 'start' }]);
});

test('text of the UI says its language only on a page in another one', async () => {
  document.documentElement.lang = 'en';
  expect(uiLang()).toEqual({});
  await setLocale('ja');
  expect(uiLang()).toEqual({ lang: 'ja' });
  document.documentElement.lang = 'ja';
  expect(uiLang()).toEqual({});
});
