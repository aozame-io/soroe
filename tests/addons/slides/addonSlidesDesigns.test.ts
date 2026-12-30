/** @soroe/addon-slides in the canvas (happy-dom): a slide's layout, and the themes that come with the addon. */
import { afterEach, beforeAll, beforeEach, expect, test } from 'bun:test';

import type { showDeck as ShowDeck } from '../../../packages/addon-slides/src/deck';
import { setupDom, waitFor } from '../../support/dom';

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
const background = (): string => article().style.getPropertyValue('--slide-background');
/** The themes are loaded when a deck first names one, as the first slide does wherever this is called. */
const loaded = (): Promise<void> => waitFor(() => background() !== '');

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

test('should take a name that every object has for a theme of the project', async () => {
  // The first slide loads the themes, the second one has the name
  document.body.innerHTML = PAGE.replace(
    '<h2>Plain</h2>',
    '<span data-slide-theme="constructor"></span><h2>Plain</h2>',
  );
  leave = showDeck('talk--docs');
  await loaded();
  next();
  expect(article().dataset['slideTheme']).toBe('constructor');
  expect(document.querySelector('[role="status"]')?.textContent).toBe('Slide 2 of 4');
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

const print = (type: 'beforeprint' | 'afterprint'): void => {
  globalThis.dispatchEvent(new Event(type));
};
const sheets = (): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>('article > section'),
];

test('should print every slide as a sheet of its own, in its own theme and layout', async () => {
  leave = showDeck('talk--docs');
  await loaded();
  print('beforeprint');
  expect(sheets().map((s) => [s.dataset['slideTheme'], s.dataset['slideLayout']])).toEqual([
    ['ink', 'cover'],
    [undefined, undefined],
    ['dark', 'quote'],
    ['mine', undefined],
  ]);
  expect(sheets().map((s) => s.style.getPropertyValue('--slide-background'))).toEqual([
    '#f7f3ea',
    '',
    '',
    '',
  ]);
  expect(sheets().map((s) => s.querySelector('h1, h2, blockquote')?.textContent)).toEqual([
    'Talk',
    'Plain',
    'Words',
    'Own',
  ]);
  // The article only holds the sheets: it is no slide itself
  expect(article().className).not.toContain('stage');
  // And it wears nothing that would reach into the sheets
  expect(article().dataset['slideTheme']).toBeUndefined();
  expect(article().dataset['slideLayout']).toBeUndefined();
  expect(background()).toBe('');
});

test('should put every element back where it was when the printing is over', async () => {
  const before = article().innerHTML;
  leave = showDeck('talk--docs');
  await loaded();
  next();
  const during = article().innerHTML;
  print('beforeprint');
  expect(article().innerHTML).not.toBe(during);
  print('afterprint');
  expect(article().innerHTML).toBe(during);
  expect(article().className).toContain('stage');
  // Twice in a row (some browsers tell it so), and let go in the middle of printing
  print('beforeprint');
  print('beforeprint');
  expect(sheets()).toHaveLength(4);
  leave();
  leave = () => undefined;
  expect(sheets()).toHaveLength(0);
  expect(article().innerHTML.replaceAll(' class=""', '')).toBe(before);
});

test('should keep only the sheet of the slide that shows on the screen while printing', () => {
  leave = showDeck('talk--docs');
  next();
  print('beforeprint');
  expect(sheets().map((s) => /away/u.test(s.className))).toEqual([true, false, true, true]);
});

test('should print a deck that is read as a page without sheets', () => {
  leave = showDeck('talk--docs');
  document.querySelector<HTMLElement>('button[aria-label="Read as a page"]')?.click();
  print('beforeprint');
  expect(sheets()).toHaveLength(0);
});
