/** @soroe/addon-slides in the canvas (happy-dom): a docs page shown as a deck, and turned back. */
import { afterEach, beforeAll, beforeEach, expect, test } from 'bun:test';

import type { showDeck as ShowDeck } from '../../../packages/addon-slides/src/deck';
import { setupDom } from '../../support/dom';

setupDom();

let showDeck: typeof ShowDeck;
beforeAll(async () => {
  ({ showDeck } = await import('../../../packages/addon-slides/src/deck'));
});

const PAGE = `<div id="docs-root"><div><article>
  <h1>Talk</h1><p>Hello</p>
  <hr>
  <h2>Second</h2><button type="button" id="theirs">A component's button</button>
  <hr>
  <h2>Third</h2><input id="field">
</article><aside id="toc">On this page</aside></div></div>`;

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

const $ = (selector: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(selector);
  if (el === null) throw new Error(`nothing matches ${selector}`);
  return el;
};
const shown = (el: Element): boolean => !/\boff/u.test(el.className);
/** The headings that show: one per slide. */
const titles = (): string[] =>
  [...document.querySelectorAll('h1, h2')].filter((h) => shown(h)).map((h) => h.textContent);
const status = (): string => $('[role="status"]').textContent;
const press = (name: string): void => {
  $(`button[aria-label="${name}"]`).click();
};
const key = (k: string, target: EventTarget = document.body, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
};

test('should show the first slide alone, with its place among the others', () => {
  leave = showDeck('talk--docs');
  expect(titles()).toEqual(['Talk']);
  expect(status()).toBe('Slide 1 of 3');
  expect(shown($('p'))).toBe(true);
  // The lines and what stands beside the page (its table of contents) are not on a slide
  expect([...document.querySelectorAll('hr')].some((hr) => shown(hr))).toBe(false);
  expect(shown($('#toc'))).toBe(false);
  expect($('button[aria-label="Previous slide"]')).toHaveProperty('disabled', true);
});

test('should move with the buttons and stop at the last slide', () => {
  leave = showDeck('talk--docs');
  press('Next slide');
  expect(titles()).toEqual(['Second']);
  press('Next slide');
  expect(titles()).toEqual(['Third']);
  expect(status()).toBe('Slide 3 of 3');
  expect($('button[aria-label="Next slide"]')).toHaveProperty('disabled', true);
  press('Previous slide');
  expect(titles()).toEqual(['Second']);
});

test('should move with the keys, and keep them from the catalog', () => {
  leave = showDeck('talk--docs');
  let reached = 0;
  const count = (): void => {
    reached += 1;
  };
  document.addEventListener('keydown', count);
  const event = key('ArrowRight');
  expect(titles()).toEqual(['Second']);
  expect(event.defaultPrevented).toBe(true);
  key('End');
  expect(titles()).toEqual(['Third']);
  key('Home');
  expect(titles()).toEqual(['Talk']);
  key(' ');
  expect(titles()).toEqual(['Second']);
  key(' ', document.body, { shiftKey: true });
  expect(titles()).toEqual(['Talk']);
  expect(reached).toBe(0);
  // A key the deck has no use for goes on to the catalog
  key('a');
  expect(reached).toBe(1);
  document.removeEventListener('keydown', count);
});

test('should leave the keys to a control of a component, and to a field', () => {
  leave = showDeck('talk--docs');
  expect(key('ArrowRight', $('#theirs')).defaultPrevented).toBe(false);
  expect(key(' ', $('#field')).defaultPrevented).toBe(false);
  expect(titles()).toEqual(['Talk']);
  // On the deck's own buttons the arrows move; Space presses the button
  expect(key(' ', $('button[aria-label="Next slide"]')).defaultPrevented).toBe(false);
  key('ArrowRight', $('button[aria-label="Next slide"]'));
  expect(titles()).toEqual(['Second']);
});

test('should turn into the page and back, on the same slide', () => {
  leave = showDeck('talk--docs');
  press('Next slide');
  press('Read as a page');
  expect(titles()).toEqual(['Talk', 'Second', 'Third']);
  expect(shown($('#toc'))).toBe(true);
  expect($('button[aria-label="Next slide"]').hidden).toBe(true);
  // As a page the keys scroll, as on any page
  expect(key('ArrowRight').defaultPrevented).toBe(false);
  press('Show as slides');
  expect(titles()).toEqual(['Second']);
});

test('should mark the page as a handout for paper, and what stands beside it', () => {
  leave = showDeck('talk--docs');
  expect($('article').className).not.toMatch(/handout/u);
  expect($('#toc').className).toMatch(/beside/u);
  press('Read as a page');
  expect($('article').className).toMatch(/handout/u);
  expect($('article').className).not.toMatch(/stage/u);
  // Shown on screen, left out on paper
  expect(shown($('#toc'))).toBe(true);
  expect($('#toc').className).toMatch(/beside/u);
});

test('should open where it was left, after the page is drawn again', () => {
  leave = showDeck('talk--docs');
  press('Next slide');
  leave();
  document.body.innerHTML = PAGE;
  leave = showDeck('talk--docs');
  expect(titles()).toEqual(['Second']);
  // Another deck starts at its own first slide (its address names no slide)
  leave();
  history.replaceState(null, '', '/iframe.html?viewMode=docs&id=other--docs');
  document.body.innerHTML = PAGE;
  leave = showDeck('other--docs');
  expect(titles()).toEqual(['Talk']);
});

test('should open on the slide of the address, and write it there when on its own', () => {
  history.replaceState(null, '', '/iframe.html?viewMode=docs&id=talk--docs#3');
  leave = showDeck('talk--docs');
  expect(titles()).toEqual(['Third']);
  press('Previous slide');
  expect(location.hash).toBe('#2');
});

test('should open on the last slide when the address names one past it', () => {
  history.replaceState(null, '', '/iframe.html?viewMode=docs&id=talk--docs#99');
  leave = showDeck('talk--docs');
  expect(titles()).toEqual(['Third']);
});

test('should give the page back as it was', () => {
  const before = $('#docs-root').innerHTML;
  leave = showDeck('talk--docs');
  press('Next slide');
  leave();
  leave = () => undefined;
  const after = $('#docs-root').innerHTML.replaceAll(/ (?:class|style)=""/gu, '');
  expect(after).toBe(before);
  expect(key('ArrowRight').defaultPrevented).toBe(false);
});

test('should say how to cut the page when it has nothing to show', () => {
  document.body.innerHTML = '<div id="docs-root"><div><article><hr></article></div></div>';
  leave = showDeck('talk--docs');
  expect($('article').textContent).toContain('no slides yet');
  expect(document.querySelector('[role="status"]')).toBeNull();
  leave();
  leave = () => undefined;
  expect($('article').textContent).not.toContain('no slides yet');
});

test('should do nothing without a docs page', () => {
  document.body.innerHTML = '<div id="storybook-root"></div>';
  leave = showDeck('talk--docs');
  expect(document.querySelector('[role="group"]')).toBeNull();
});

test('should fill the screen on F, and open a tab of its own where it may not', () => {
  leave = showDeck('talk--docs');
  const calls: string[] = [];
  Object.defineProperty(document, 'fullscreenEnabled', { value: true, configurable: true });
  document.documentElement.requestFullscreen = () => {
    calls.push('full');
    return Promise.resolve();
  };
  key('f');
  expect(calls).toEqual(['full']);
  Object.defineProperty(document, 'fullscreenEnabled', { value: false, configurable: true });
  const open = globalThis.open.bind(globalThis);
  globalThis.open = (url) => {
    calls.push(String(url));
    return null;
  };
  press('Next slide');
  press('Full screen');
  globalThis.open = open;
  expect(calls).toEqual(['full', '/iframe.html?viewMode=docs&id=talk--docs#2']);
});

test('should still work, from the first slide, where the page may not use storage', () => {
  const real = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    get: () => {
      throw new DOMException('denied', 'SecurityError');
    },
  });
  try {
    leave = showDeck('talk--docs');
    expect(status()).toBe('Slide 1 of 3');
    key('ArrowRight');
    expect(status()).toBe('Slide 2 of 3');
  } finally {
    if (real !== undefined) Object.defineProperty(globalThis, 'sessionStorage', real);
  }
});
