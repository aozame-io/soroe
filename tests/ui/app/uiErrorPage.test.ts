/** ErrorPage: the words and the drawing of each kind, what replaces them, and the drawing as text. */
import { afterEach, describe, expect, test } from 'bun:test';

import { jsx } from '../../../vendor/preact';
import { flush, setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { ERROR_ART, ERROR_KINDS, errorArtSvg } = await import('../../../packages/ui/src/errorArt');
const { en, ja, zhHans } = await import('../../../packages/ui/jsx/lib/words');

afterEach(clear);

describe('the words of a kind', () => {
  test('each kind has a title and a text in every language, and no two kinds say the same', () => {
    [en, ja, zhHans].forEach((words) => {
      expect(Object.keys(words.errors).toSorted()).toEqual([...ERROR_KINDS].toSorted());
      const titles = ERROR_KINDS.map((kind) => words.errors[kind].title);
      expect(new Set(titles).size).toBe(ERROR_KINDS.length);
      ERROR_KINDS.forEach((kind) => {
        expect(words.errors[kind].text.length).toBeGreaterThan(5);
      });
    });
  });
  test('with nothing given, the page says the words of the kind under one heading', () => {
    draw(ui.ErrorPage, { kind: 'notFound' as const });
    expect(all('h1').map((h) => h.textContent)).toEqual(['Page not found']);
    expect(one('p').textContent).toBe(en.errors.notFound.text);
    expect(all('[role="alert"], details')).toEqual([]);
  });
  test('the language of the provider changes them', async () => {
    draw(ui.UiProvider, {
      locale: 'ja',
      words: { ja },
      children: jsx(ui.ErrorPage, { kind: 'offline' }),
    });
    // Without this wait, the clock tests of uiTexts.test.ts time out when they run after this file.
    // Why a provider that is taken away before its effects ran does that is not tracked down yet
    await flush(60);
    expect(one('h1').textContent).toBe('インターネットにつながっていません');
  });
  test('a kind left out is an error of the server', () => {
    draw(ui.ErrorPage, {});
    expect(one('h1').textContent).toBe(en.errors.serverError.title);
  });
});

describe('what the app gives', () => {
  test('its own title, text, code and actions take their places, in reading order', () => {
    draw(ui.ErrorPage, {
      kind: 'maintenance' as const,
      code: '503',
      title: 'Back at 6:00',
      children: 'We are moving the shop.',
      actions: 'Look again',
      level: 2 as const,
    });
    expect(one('h2').textContent).toBe('Back at 6:00');
    expect(all('h1')).toEqual([]);
    expect(all('p').map((p) => p.textContent)).toEqual(['503', 'We are moving the shop.']);
    expect(one('.soroe-actions').textContent).toBe('Look again');
    const order = [...one('.soroe-error-page').children].map((el) => el.tagName.toLowerCase());
    expect(order).toEqual(['svg', 'p', 'h2', 'p', 'div']);
  });
  test('`details` stay folded behind a line with a name, and keep their line breaks', () => {
    draw(ui.ErrorPage, { details: 'TypeError\n  at total', detailsLabel: 'For support' });
    const details = one('details') as HTMLDetailsElement;
    expect(details.open).toBe(false);
    expect(one('summary').textContent).toBe('For support');
    expect(one('pre').textContent).toBe('TypeError\n  at total');
    clear();
    draw(ui.ErrorPage, { details: 'x' });
    expect(one('summary').textContent).toBe('Details');
  });
  test('`alert`, `compact` and `fill` mark the box', () => {
    draw(ui.ErrorPage, { alert: true, compact: true, fill: true });
    const box = one('.soroe-error-page');
    expect(box.getAttribute('role')).toBe('alert');
    expect(box.classList.contains('is-compact')).toBe(true);
    expect(box.classList.contains('is-fill')).toBe(true);
  });
  test('another drawing takes the place of the own one, and `null` shows none', () => {
    draw(ui.ErrorPage, { art: 'PICTURE' });
    expect(all('svg')).toEqual([]);
    expect(one('.soroe-error-page').firstChild?.textContent).toBe('PICTURE');
    clear();
    draw(ui.ErrorPage, { art: null });
    expect(one('.soroe-error-page').firstElementChild?.tagName).toBe('H1');
  });
});

describe('the drawings', () => {
  test('each kind has one, hidden from screen readers, with as many shapes as its data', () => {
    ERROR_KINDS.forEach((kind) => {
      draw(ui.ErrorArt, { kind });
      const svg = one('svg');
      expect(svg.getAttribute('aria-hidden')).toBe('true');
      expect(svg.getAttribute('viewBox')).toBe('0 0 160 120');
      expect(svg.children.length).toBe(ERROR_ART[kind].length);
      clear();
    });
  });
  test('as text, a drawing has the same shapes, colors from the tokens, and nothing to escape', () => {
    ERROR_KINDS.forEach((kind) => {
      const text = errorArtSvg(kind);
      expect(text.startsWith('<svg viewBox="0 0 160 120" width="160" height="120"')).toBe(true);
      expect(text.match(/<(?:rect|circle|path|line) /gu)?.length).toBe(ERROR_ART[kind].length);
      expect(text).toContain('aria-hidden="true"');
      expect(text).not.toMatch(/undefined|&/u);
    });
    expect(errorArtSvg('offline', 'art')).toContain('<svg class="art" ');
    expect(errorArtSvg('offline')).toContain('stroke-linecap:round');
    expect(errorArtSvg('notFound')).toContain('fill:var(--soroe-accent)');
    expect(errorArtSvg('notFound')).toContain('stroke-dasharray:5 6');
  });
});
