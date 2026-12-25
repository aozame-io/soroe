/**
 * A provider in a provider, and a locale that is not one: the words follow the language of the part
 * of the page they are in, and a wrong locale never takes the page down.
 */
import { afterEach, expect, test } from 'bun:test';

import type { ComponentChildren } from '#preact';

import { flush, setupDom } from '../../dom';

setupDom();
const { jsx, render } = await import('#preact');
const ui = await import('../../../packages/ui/jsx/index');
const { ja } = await import('../../../packages/ui/jsx/lib/words');

afterEach(() => {
  render(null, document.body);
  document.documentElement.lang = '';
});
const draw = async (view: ComponentChildren): Promise<void> => {
  render(view, document.body);
  await flush(60);
};
const pages = (label: string): ComponentChildren =>
  jsx(ui.Pagination, { label, page: 2, count: 3, href: String });
/** The name of the "previous page" link in the pagination with this label. */
const previous = (label: string): string | null | undefined =>
  document
    .querySelector(`[aria-label="${label}"]`)
    ?.querySelector('a[aria-label], button[aria-label]')
    ?.getAttribute('aria-label');

test('a provider inside says the words of its own language', async () => {
  await draw(
    jsx(ui.UiProvider, {
      locale: 'en-US',
      words: { ja },
      children: [pages('Outer'), jsx(ui.UiProvider, { locale: 'ja-JP', children: pages('Inner') })],
    }),
  );
  expect(previous('Outer')).toBe('Previous page');
  expect(previous('Inner')).toBe(ja.previousPage);
});

test('a provider inside with its own words keeps the rest from outside', async () => {
  await draw(
    jsx(ui.UiProvider, {
      locale: 'ja-JP',
      words: { ja },
      children: jsx(ui.UiProvider, {
        words: { fr: { previousPage: 'Page précédente' } },
        children: pages('Inner'),
      }),
    }),
  );
  expect(previous('Inner')).toBe(ja.previousPage);
});

test.each([
  ['', undefined],
  ['en_US', 'en-US'],
  ['not a locale', undefined],
  ['JA-jp', 'ja-JP'],
])('the locale %p is read as %p', async (locale, lang) => {
  await draw(
    jsx(ui.UiProvider, {
      locale,
      children: [
        pages('P'),
        jsx(ui.DateField, { label: 'Day', value: '2026-12-23', onChange: () => undefined }),
        jsx(ui.TimeField, { label: 'Time', locale, value: '09:30', onChange: () => undefined }),
      ],
    }),
  );
  expect(document.querySelector<HTMLElement>('[data-soroe-theme]:not(html)')?.lang).toBe(
    lang ?? '',
  );
  expect(previous('P')).toBe('Previous page');
});
