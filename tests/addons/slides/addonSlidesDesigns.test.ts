/** @soroe/addon-slides in the canvas (happy-dom): a slide's layout, and the themes that come with the addon. */
import { afterEach, beforeAll, beforeEach, expect, test } from 'bun:test';

import type { showDeck as ShowDeck } from '../../../packages/addon-slides/src/deck';
import { setupDom } from '../../dom';

setupDom();

let showDeck: typeof ShowDeck;
beforeAll(async () => {
  ({ showDeck } = await import('../../../packages/addon-slides/src/deck'));
});

const PAGE = `<div id="docs-root"><div><article>
  <span data-slide-layout="cover" data-slide-theme="ink"></span><h1>Talk</h1>
  <hr>
  <h2>Plain</h2>
  <hr>
  <span data-slide-layout="quote"></span><span data-slide-theme="dark"></span><blockquote>Words</blockquote>
  <hr>
  <span data-slide-theme="mine"></span><h2>Own</h2>
</article></div></div>`;

let leave: () => void = () => undefined;
beforeEach(() => {
  sessionStorage.clear();
  history.replaceState(null, '', '/iframe.html?viewMode=docs&id=talk--docs');
  document.body.innerHTML = PAGE;
});
afterEach(() => {
  leave();
  leave = () => undefined;
});

const article = (): HTMLElement => {
  const el = document.querySelector<HTMLElement>('article');
  if (el === null) throw new Error('no article');
  return el;
};
const next = (): void => {
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
};
/** The themes are loaded when a deck first names one. */
const loaded = (): Promise<void> => Bun.sleep(20);
const background = (): string => article().style.getPropertyValue('--slide-background');

test('should give the slide that shows its layout, and none to a slide without one or to the page', () => {
  leave = showDeck('talk--docs');
  expect(article().dataset['slideLayout']).toBe('cover');
  next();
  expect(article().dataset['slideLayout']).toBeUndefined();
  next();
  expect(article().dataset['slideLayout']).toBe('quote');
  document.querySelector<HTMLElement>('button[aria-label="Read as a page"]')?.click();
  expect(article().dataset['slideLayout']).toBeUndefined();
});

test('should not start a sheet of paper at an element that only names the layout', () => {
  leave = showDeck('talk--docs');
  const leads = [...document.querySelectorAll('article > [class*="lead"]')].map((el) => el.tagName);
  expect(leads).toEqual(['H1', 'H2', 'BLOCKQUOTE', 'H2']);
});

test('should dress the slide in a theme that comes with the addon, and undress the next one', async () => {
  leave = showDeck('talk--docs');
  await loaded();
  expect(background()).toBe('#f7f3ea');
  expect(article().style.getPropertyValue('--slide-font')).toContain('serif');
  next();
  expect(background()).toBe('');
  expect(article().style.getPropertyValue('--slide-font')).toBe('');
});

test('should leave the themes of the style sheet and of the project to their style sheets', async () => {
  leave = showDeck('talk--docs');
  await loaded();
  next();
  next();
  expect(article().dataset['slideTheme']).toBe('dark');
  expect(background()).toBe('');
  next();
  expect(article().dataset['slideTheme']).toBe('mine');
  expect(background()).toBe('');
});

test('should take the theme off when the deck is let go', async () => {
  leave = showDeck('talk--docs');
  await loaded();
  leave();
  leave = () => undefined;
  expect(background()).toBe('');
  expect(article().getAttribute('style') ?? '').not.toContain('--slide');
});

test('should use a theme that comes with the addon for the whole deck', async () => {
  document.body.innerHTML =
    '<div id="docs-root"><article><h1>One</h1><hr><h2>Two</h2></article></div>';
  leave = showDeck('talk--docs', { theme: 'chalk' });
  await loaded();
  expect(background()).toBe('#23392f');
  next();
  expect(background()).toBe('#23392f');
});
