/** What the preview shows in place of a story: one that threw, and one that is not in the catalog. */
import { beforeEach, describe, expect, spyOn, test } from 'bun:test';

import { setupDom } from '../support/dom';

setupDom();
const { showError, StoryNotFoundError } = await import('../../src/ui/preview/dom');

const PAGE = `<div id="error-display" role="alert" hidden><div id="error-art"></div><h1>Failed to render story</h1><p id="error-hint"></p><pre id="error-message"></pre><pre id="error-stack"></pre></div>`;

const box = (): HTMLElement => document.querySelector('#error-display') as HTMLElement;
const text = (selector: string): string => box().querySelector(selector)?.textContent ?? '';
const stack = (): HTMLElement => box().querySelector('#error-stack') as HTMLElement;

beforeEach(() => {
  document.body.innerHTML = PAGE;
});

describe('a story that threw', () => {
  test('shows the message and the stack under a title that says so, and returns both', () => {
    const error = new TypeError('price is undefined');
    error.stack = 'TypeError: price is undefined\n    at total (cart.ts:12)';
    const shown = showError(box(), error);
    expect(shown).toEqual({ message: 'price is undefined', stack: error.stack });
    expect(box().hidden).toBe(false);
    expect(box().dataset['missing']).toBeUndefined();
    expect(text('h1')).toBe('Failed to render story');
    expect(text('#error-hint')).toContain('threw this error');
    expect(text('#error-message')).toBe('price is undefined');
    expect(stack().textContent).toBe(error.stack);
    expect(stack().hidden).toBe(false);
    expect(box().querySelector('#error-art svg')?.getAttribute('aria-hidden')).toBe('true');
  });
  test('what is thrown may be anything; without a stack its box is not shown', () => {
    const error = new Error('plain');
    error.stack = '';
    expect(showError(box(), error).stack).toBe('');
    expect(stack().hidden).toBe(true);
    expect(showError(box(), 'just text').message).toBe('just text');
    expect(text('#error-message')).toBe('just text');
  });
});

describe('a story that is not there', () => {
  test('is not an error of the story: another title and drawing, the id, and no stack', () => {
    const thrown = box().cloneNode(true) as HTMLElement;
    showError(thrown, new Error('x'));
    const shown = showError(box(), new StoryNotFoundError('button--gone'));
    expect(shown.message).toBe(
      'Story "button--gone" not found. It may have been renamed or removed.',
    );
    expect(box().dataset['missing']).toBe('');
    expect(text('h1')).toBe('Story not found');
    expect(text('#error-hint')).toContain('sidebar');
    expect(text('#error-message')).toContain('button--gone');
    expect(stack().hidden).toBe(true);
    expect(box().querySelector('#error-art')?.innerHTML).not.toBe(
      thrown.querySelector('#error-art')?.innerHTML,
    );
  });
  test('a story that throws after it goes back to the screen of an error', () => {
    showError(box(), new StoryNotFoundError('a--b'));
    showError(box(), new Error('boom'));
    expect(box().dataset['missing']).toBeUndefined();
    expect(text('h1')).toBe('Failed to render story');
    expect(stack().hidden).toBe(false);
  });
});

describe('a story whose file did not come', () => {
  test.each([
    'Failed to fetch dynamically imported module: http://x/assets/a.js',
    'error loading dynamically imported module: http://x/assets/a.js',
    'Importing a module script failed.',
  ])('%s: says so, with a button that loads the page again, not a stack', (message) => {
    showError(box(), new TypeError(message));
    expect(text('h1')).toBe('The story could not be loaded');
    expect(text('#error-hint')).toContain('published again');
    expect(text('#error-message')).toBe(message);
    expect(stack().hidden).toBe(true);
    const reload = spyOn(globalThis.location, 'reload').mockImplementation(() => undefined);
    box().querySelector<HTMLElement>('#error-reload')?.click();
    expect(reload).toHaveBeenCalledTimes(1);
    reload.mockRestore();
  });
  test('the button is there once, and gone with the next error', () => {
    showError(box(), new TypeError('Importing a module script failed.'));
    showError(box(), new TypeError('Importing a module script failed.'));
    expect(box().querySelectorAll('#error-reload')).toHaveLength(1);
    showError(box(), new TypeError('x is not a function'));
    expect(box().querySelector('#error-reload')).toBeNull();
    expect(text('h1')).toBe('Failed to render story');
  });
});

test('a page with only the two boxes (an older build, a test) still shows the error', () => {
  document.body.innerHTML =
    '<div id="error-display" hidden><pre id="error-message"></pre><pre id="error-stack"></pre></div>';
  showError(box(), new Error('boom'));
  expect(box().hidden).toBe(false);
  expect(text('#error-message')).toBe('boom');
});
