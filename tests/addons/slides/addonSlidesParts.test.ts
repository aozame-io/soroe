/** @soroe/addon-slides in the canvas (happy-dom): steps, themes and speaker notes of a deck. */
import { afterEach, beforeAll, beforeEach, expect, test } from 'bun:test';

import type { showDeck as ShowDeck } from '../../../packages/addon-slides/src/deck';
import type { openNotes as OpenNotes } from '../../../packages/addon-slides/src/notes';
import { setupDom } from '../../support/dom';

setupDom();

let showDeck: typeof ShowDeck;
let openNotes: typeof OpenNotes;
beforeAll(async () => {
  ({ showDeck } = await import('../../../packages/addon-slides/src/deck'));
  ({ openNotes } = await import('../../../packages/addon-slides/src/notes'));
});

const PLAIN =
  '<div id="docs-root"><div><article><h1>Talk</h1><hr><h2>Second</h2></article></div></div>';

let leave: () => void = () => undefined;
beforeEach(() => {
  sessionStorage.clear();
  history.replaceState(null, '', '/iframe.html?viewMode=docs&id=talk--docs');
  document.body.innerHTML = PLAIN;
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

const RICH = `<div id="docs-root"><div><article>
  <h1>Talk</h1><aside data-slide-notes><p>Say hello</p></aside>
  <hr>
  <span data-slide-theme="dark"></span>
  <h2>Points</h2><div data-slide-steps><ul><li id="a">A</li><li id="b">B</li></ul></div>
  <hr>
  <aside data-slide-notes><p>On no slide</p></aside>
  <hr>
  <h2>End</h2>
</article></div></div>`;
const waits = (el: Element): boolean => /waiting/u.test(el.className);
const theme = (): string | null => $('article').dataset['slideTheme'] ?? null;

test('should show the items of a stepped list one press at a time, and take them away going back', () => {
  document.body.innerHTML = RICH;
  leave = showDeck('talk--docs');
  key('ArrowRight');
  expect(titles()).toEqual(['Points']);
  expect([waits($('#a')), waits($('#b'))]).toEqual([true, true]);
  key('ArrowRight');
  expect([waits($('#a')), waits($('#b'))]).toEqual([false, true]);
  expect(status()).toBe('Slide 2 of 3');
  key('ArrowRight');
  expect([waits($('#a')), waits($('#b'))]).toEqual([false, false]);
  key('ArrowLeft');
  expect([waits($('#a')), waits($('#b'))]).toEqual([false, true]);
  key('ArrowRight');
  key('ArrowRight');
  expect(titles()).toEqual(['End']);
  // Coming back, the list is whole
  key('ArrowLeft');
  expect([waits($('#a')), waits($('#b'))]).toEqual([false, false]);
});

test('should show every step when the deck is read as a page, and after it is let go', () => {
  document.body.innerHTML = RICH;
  leave = showDeck('talk--docs');
  key('ArrowRight');
  press('Read as a page');
  expect(waits($('#a'))).toBe(false);
  press('Show as slides');
  expect(waits($('#a'))).toBe(true);
  leave();
  leave = () => undefined;
  expect(waits($('#a'))).toBe(false);
});

test("should give a slide its own theme, the deck's theme otherwise, and none to the page", () => {
  document.body.innerHTML = RICH;
  leave = showDeck('talk--docs', { theme: 'light' });
  expect(theme()).toBe('light');
  key('ArrowRight');
  expect(theme()).toBe('dark');
  press('Read as a page');
  expect(theme()).toBeNull();
  press('Show as slides');
  leave();
  leave = () => undefined;
  expect(theme()).toBeNull();
});

test('should not take a theme whose name could not stand in a selector', () => {
  document.body.innerHTML = RICH;
  leave = showDeck('talk--docs', { theme: 'a b' });
  expect(theme()).toBeNull();
});

test('should keep the speaker notes off the slides and off the page, and make no slide of notes alone', () => {
  document.body.innerHTML = RICH;
  leave = showDeck('talk--docs');
  expect(status()).toBe('Slide 1 of 3');
  const notes = [...document.querySelectorAll('[data-slide-notes]')];
  expect(notes.every((el) => /note/u.test(el.className))).toBe(true);
  press('Read as a page');
  expect(notes.every((el) => /note/u.test(el.className))).toBe(true);
  expect(document.querySelector('button[aria-label="Speaker notes"]')).not.toBeNull();
});

test('should offer no notes button in a deck without notes', () => {
  leave = showDeck('talk--docs');
  expect(document.querySelector('button[aria-label="Speaker notes"]')).toBeNull();
});

test('should show the notes of the slide, and what comes next, in the speaker window', () => {
  document.body.innerHTML = RICH;
  const opened: Window[] = [];
  const realOpen = globalThis.open;
  globalThis.open = ((...args: Parameters<typeof globalThis.open>) => {
    const win = realOpen.call(globalThis, ...args);
    if (win !== null) opened.push(win);
    return win;
  }) satisfies typeof globalThis.open;
  try {
    leave = showDeck('talk--docs');
    key('n');
    const [win] = opened;
    if (win === undefined) throw new Error('no window was opened');
    const text = (): string => win.document.body.textContent;
    expect(text()).toContain('Say hello');
    expect(text()).toContain('Slide 1 of 3');
    expect(text()).toContain('Next: Points');
    // The slide keeps its own notes: the window has copies
    expect($('[data-slide-notes]').textContent).toBe('Say hello');
    key('ArrowRight');
    expect(text()).toContain('No notes for this slide.');
    expect(text()).toContain('Next: End');
    // The window moves the deck, by its buttons and by the deck's keys
    win.document.querySelector<HTMLButtonElement>('button[aria-label="Previous slide"]')?.click();
    expect(status()).toBe('Slide 1 of 3');
    win.document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    expect(status()).toBe('Slide 3 of 3');
    expect(text()).toContain('Last slide');
    key('n');
    expect(win.closed).toBe(true);
  } finally {
    globalThis.open = realOpen;
  }
});

test('should say so when the browser keeps the speaker window from opening', () => {
  document.body.innerHTML = RICH;
  const realOpen = globalThis.open;
  globalThis.open = () => null;
  try {
    leave = showDeck('talk--docs');
    key('n');
    expect(status()).toBe('Pop-ups are blocked');
    key('ArrowRight');
    expect(status()).toBe('Slide 2 of 3');
  } finally {
    globalThis.open = realOpen;
  }
});

test('should move by one slide from a speaker window that was open before the page was loaded again', () => {
  document.body.innerHTML = RICH.replaceAll('data-slide-steps', '');
  const realOpen = globalThis.open;
  const win = realOpen.call(globalThis, '', 'soroe-slides-notes');
  // The browser gives the window of that name again, with what the page before it had put there
  globalThis.open = () => win;
  try {
    leave = showDeck('talk--docs');
    openNotes(
      () => undefined,
      () => {
        key('ArrowRight');
      },
    );
    key('n');
    win?.document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    expect(status()).toBe('Slide 2 of 3');
  } finally {
    globalThis.open = realOpen;
  }
});
