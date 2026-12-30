/** The highlight overlay from the keyboard: WCAG 2.1.1 (Keyboard) and 2.4.3 (Focus Order). */
import { afterAll, afterEach, beforeAll, expect, test } from 'bun:test';

import { HIGHLIGHT, RESET_HIGHLIGHT } from '../../src/highlightApi';
import { dispatch } from '../../src/story/run/hub';
import { installHighlights } from '../../src/ui/preview/highlight/highlights';
import { setupDom } from '../support/dom';

setupDom('<div id="storybook-root"><button id="b">B</button><p>P</p></div>');

let stop: () => void = () => undefined;
const box = (): HTMLElement | null =>
  document.querySelector('#storybook-highlights-root > div[data-highlight-id]');
const menu = (): HTMLElement | null => document.querySelector('#storybook-highlights-menu');
const press = (key: string): void => {
  (document.activeElement ?? document.body).dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
  );
};
const withMenu = {
  id: 'menu',
  selectors: ['#b'],
  menu: [
    [
      { id: 'one', title: 'One', clickable: true },
      { id: 'two', title: 'Two', clickable: true },
    ],
  ],
};

beforeAll(() => {
  stop = installHighlights();
});
afterAll(() => {
  stop();
});
afterEach(() => {
  dispatch(RESET_HIGHLIGHT, []);
});

test('an outline is a named button only while it has a menu', () => {
  dispatch(HIGHLIGHT, [{ id: 'plain', selectors: ['#b'] }]);
  expect(box()?.hasAttribute('tabindex')).toBe(false);
  dispatch(HIGHLIGHT, [withMenu]);
  expect(box()?.getAttribute('tabindex')).toBe('0');
  expect(box()?.getAttribute('role')).toBe('button');
  expect(box()?.getAttribute('aria-label')).toBe('<button id="b">B</button>');
  dispatch(RESET_HIGHLIGHT, []);
  dispatch(HIGHLIGHT, [{ id: 'plain', selectors: ['#b'] }]);
  expect(box()?.hasAttribute('role')).toBe(false);
});

['Enter', ' '].forEach((key) => {
  test(`"${key}" opens the menu with the focus in it, Escape gives the focus back`, () => {
    dispatch(HIGHLIGHT, [withMenu]);
    box()?.focus();
    press(key);
    expect(menu()?.style.display).toBe('block');
    expect(menu()?.getAttribute('role')).toBe('dialog');
    expect(menu()?.getAttribute('aria-label')).toContain('id="b"');
    expect(document.activeElement?.textContent).toBe('One');
    press('Escape');
    expect(menu()?.style.display).toBe('none');
    expect(document.activeElement).toBe(box());
  });
});

test('the focus stays on its button when the page changes and the menu is drawn again', () => {
  dispatch(HIGHLIGHT, [withMenu]);
  box()?.focus();
  press('Enter');
  menu()?.querySelectorAll('button')[1]?.focus();
  dispatch(HIGHLIGHT, [{ id: 'extra', selectors: ['p'] }]);
  expect(document.activeElement?.textContent).toBe('Two');
});

test('a menu with nothing to choose takes the focus itself', () => {
  dispatch(HIGHLIGHT, [{ ...withMenu, menu: [[{ id: 'info', title: 'Info' }]] }]);
  box()?.focus();
  press('Enter');
  expect(document.activeElement).toBe(menu());
});

test('other keys, and Escape with nothing open, are left to the story', () => {
  dispatch(HIGHLIGHT, [withMenu]);
  let seen = 0;
  const count = (): void => {
    seen += 1;
  };
  document.addEventListener('keydown', count);
  document.querySelector<HTMLElement>('#b')?.focus();
  ['Enter', 'Escape', 'a'].forEach((key) => {
    press(key);
  });
  document.removeEventListener('keydown', count);
  expect(seen).toBe(3);
  expect(menu()?.style.display).toBe('none');
});
