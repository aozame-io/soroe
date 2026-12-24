/** The viewer as it is drawn from src/: the links of the pages. */
import { afterEach, describe, expect, test } from 'bun:test';

import { waitFor } from '../../../tests/dom';
import { all, clear } from '../../../tests/stage';
import type { PdfLink } from '../src/engine';
import { field, show } from './drawn';
import { a4, fakeEngine } from './fakeEngine';

afterEach(clear);

const BOX = { left: 40, top: 60, width: 200, height: 16 };
const links = (page: number): PdfLink[] =>
  page === 1
    ? [
        { ...BOX, page: 9 },
        { ...BOX, top: 90, url: 'https://example.com/shop' },
        { ...BOX, top: 120, url: 'file:///etc/passwd' },
      ]
    : [];
const engine = (): ReturnType<typeof fakeEngine>['engine'] => fakeEngine(a4(12), { links }).engine;
const shown = (): HTMLAnchorElement[] => all('[data-page="1"] a') as HTMLAnchorElement[];

describe('the links of the pages', () => {
  test('are on their page, over its text: to a page of the file, and to an address in another tab', async () => {
    await show({ engine: engine() });
    await waitFor(() => shown().length > 0);
    expect(shown().map((link) => link.getAttribute('aria-label'))).toEqual([
      'Go to page 9',
      'https://example.com/shop',
    ]);
    expect(shown()[1]?.target).toBe('_blank');
    // The link to a page names the element of that page
    const to = shown()[0]?.getAttribute('href') ?? '';
    expect(to).toMatch(/^#soroe-pdf-\d+-page-9$/u);
    expect(document.querySelector(to)?.getAttribute('aria-label')).toBe('Page 9');
    // After the canvas and the text, so that a press reaches the link
    const page = shown()[0]?.closest('[data-page]');
    expect(page?.lastElementChild?.contains(shown()[0] ?? null)).toBe(true);
    expect(all('[data-page="2"] a')).toEqual([]);
  });

  test('a press on a link to a page goes there', async () => {
    await show({ engine: engine() });
    await waitFor(() => shown().length > 0);
    shown()[0]?.click();
    await waitFor(() => field().value === '9');
  });

  test('are placed anew when the zoom changes, and named in the language of the viewer', async () => {
    await show({ engine: engine(), zoom: 2, locale: 'ja' });
    await waitFor(() => shown().length > 0);
    expect(shown()[0]?.style.left).toBe('80px');
    expect(shown()[0]?.style.width).toBe('400px');
    expect(shown()[0]?.getAttribute('aria-label')).toBe('9 ページへ移動');
    await show({ engine: engine(), zoom: 2, locale: 'zh' });
    await waitFor(() => shown()[0]?.getAttribute('aria-label') === '前往第 9 页');
  });

  test('`links={false}` leaves them out', async () => {
    await show({ engine: engine(), links: false });
    await waitFor(() => all('[data-page="1"] span').length > 0);
    expect(all('a')).toEqual([]);
  });
});
