/** What stands over the canvas while a story is on its way, and when it does not come (happy-dom). */
import { afterEach, beforeEach, expect, jest, test } from 'bun:test';

import { setupDom } from '../../support/dom';

setupDom();
const { canvasWait, FAILED_MS, QUIET_MS, SLOW_MS } =
  await import('../../../src/ui/manager/canvas/canvasWait');

let host: HTMLElement;
let retried = 0;
const retry = (): void => {
  retried += 1;
};
const words = (): string[] => [...host.querySelectorAll('p')].map((p) => p.textContent);
const button = (): HTMLButtonElement | null => host.querySelector('button');
const failure = (text: string) => ({ text, detail: 'why', retry });

beforeEach(() => {
  jest.useFakeTimers();
  host = document.createElement('div');
  document.body.append(host);
  retried = 0;
});
afterEach(() => {
  jest.useRealTimers();
  host.remove();
});

test('a quick answer shows nothing at all', () => {
  const wait = canvasWait(host);
  wait.start({ title: 'Button / Primary', blank: true, retry });
  jest.advanceTimersByTime(QUIET_MS - 1);
  expect(host.innerHTML).toBe('');
  wait.done();
  jest.advanceTimersByTime(SLOW_MS);
  expect(host.innerHTML).toBe('');
});

test('after a moment it names the story, after a long one it offers to load it again', () => {
  const wait = canvasWait(host);
  wait.start({ title: undefined, blank: true, retry });
  jest.advanceTimersByTime(QUIET_MS);
  expect(host.getAttribute('role')).toBe('status');
  expect(words()).toEqual(['Loading…']);
  // The index came: the same wait, now with a name
  wait.start({ title: 'Button / Primary', blank: true, retry });
  expect(words()).toEqual(['Loading “Button / Primary”…']);
  expect(button()).toBeNull();
  jest.advanceTimersByTime(SLOW_MS - QUIET_MS);
  expect(words()).toContain('This is taking longer than usual.');
  button()?.click();
  expect(retried).toBe(1);
  wait.done();
  expect(host.innerHTML).toBe('');
});

test('over a story that is still there, the words are for screen readers until it takes long', () => {
  const wait = canvasWait(host);
  wait.start({ title: 'Card / Wide', blank: false, retry });
  jest.advanceTimersByTime(QUIET_MS);
  expect(host.querySelector('.soroe-sign')?.className).toContain('is-quiet');
  expect(words()).toEqual(['Loading “Card / Wide”…']);
  jest.advanceTimersByTime(SLOW_MS);
  expect(host.querySelector('.soroe-sign')?.className).not.toContain('is-quiet');
});

test('what may still turn out well gets a moment to do so', () => {
  const wait = canvasWait(host);
  wait.start({ title: 'A / B', blank: true, retry });
  wait.fail(failure('maybe'), FAILED_MS);
  jest.advanceTimersByTime(FAILED_MS - 1);
  wait.done();
  jest.advanceTimersByTime(SLOW_MS);
  expect(host.innerHTML).toBe('');
});

test('the first reason stays; a sure one goes before a maybe; a new start takes it away', () => {
  const wait = canvasWait(host);
  let shown = 0;
  wait.start({ title: 'A / B', blank: true, retry });
  wait.fail(failure('first'), FAILED_MS);
  wait.fail(failure('second'), FAILED_MS);
  wait.fail({ ...failure('sure'), onShown: () => void (shown += 1) });
  jest.advanceTimersByTime(FAILED_MS);
  expect(words()).toEqual(['sure', 'why']);
  expect(shown).toBe(1);
  wait.fail(failure('late'), FAILED_MS);
  jest.advanceTimersByTime(SLOW_MS);
  expect(words()).toEqual(['sure', 'why']);
  button()?.click();
  expect(retried).toBe(1);
  wait.start({ title: 'A / B', blank: true, retry });
  expect(host.innerHTML).toBe('');
  wait.done();
});

test('a preview that runs after all takes a maybe back, before it shows and after, but not a sure one', () => {
  const wait = canvasWait(host);
  wait.start({ title: 'A / B', blank: true, retry });
  wait.fail(failure('maybe'), FAILED_MS);
  jest.advanceTimersByTime(FAILED_MS - 1);
  expect(wait.recover()).toBe(false);
  // The story itself is still on its way
  jest.advanceTimersByTime(FAILED_MS);
  expect(words()).toEqual(['Loading “A / B”…']);
  wait.fail(failure('maybe'), FAILED_MS);
  jest.advanceTimersByTime(FAILED_MS);
  expect(words()).toEqual(['maybe', 'why']);
  expect(wait.recover()).toBe(true);
  expect(host.innerHTML).toBe('');
  wait.fail(failure('sure'));
  expect(wait.recover()).toBe(false);
  jest.advanceTimersByTime(0);
  expect(words()).toEqual(['sure', 'why']);
  wait.done();
});
