/** `storyFrame()`'s iframes: lazy, and one at a time for stories with a play function (happy-dom). */
import { afterEach, beforeAll, expect, spyOn, test } from 'bun:test';

import type { lazyFrame as LazyFrame } from '../src/client/preview/storyFrames';
import { flush, ORIGIN, setupDom } from './dom';

setupDom();

/** Stands in for the browser's: a test says when an element comes into view. */
const inView = new Map<Element, () => void>();
let lazyFrame: typeof LazyFrame;
beforeAll(async () => {
  // happy-dom never loads iframe pages and logs each attempt
  const logError = console.error.bind(console);
  spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
    if (!String(args[0]).includes('Iframe page loading is disabled')) logError(...args);
  });
  class Observer {
    readonly run: (entries: { isIntersecting: boolean }[]) => void;
    constructor(run: (entries: { isIntersecting: boolean }[]) => void) {
      this.run = run;
    }
    observe(el: Element): void {
      this.run([{ isIntersecting: false }]);
      inView.set(el, () => {
        this.run([{ isIntersecting: true }]);
      });
    }
    disconnect(): void {
      this.run([]);
    }
  }
  Object.defineProperty(globalThis, 'IntersectionObserver', { value: Observer });
  ({ lazyFrame } = await import('../src/client/preview/storyFrames'));
});
afterEach(() => {
  document.body.replaceChildren();
});

const srcOf = (f: HTMLIFrameElement): string | null => f.getAttribute('src');
const show = (src: string): HTMLIFrameElement => {
  const frame = lazyFrame(src, true);
  // happy-dom gives an iframe no window of its own
  Object.defineProperty(frame, 'contentWindow', { value: { src } });
  document.body.append(frame);
  inView.get(frame)?.();
  return frame;
};
const say = (from: HTMLIFrameElement, msg: object): void => {
  const data = { soroe: true, id: 'a', ...msg };
  globalThis.dispatchEvent(
    new MessageEvent('message', { data, origin: ORIGIN, source: from.contentWindow }),
  );
};

test('a story without a play function is left to the browser', () => {
  const frame = lazyFrame('one', false);
  expect([srcOf(frame), frame.loading]).toEqual(['one', 'lazy']);
});

test('stories that play wait for each other, in the order they came into view', async () => {
  const [a, b, c] = [show('a'), show('b'), show('c')];
  await flush();
  expect([a, b, c].map(srcOf)).toEqual(['a', null, null]);
  say(a, { type: 'playStatus', status: 'running', steps: [] });
  say(b, { type: 'playStatus', status: 'passed', steps: [] });
  await flush();
  expect(srcOf(b)).toBeNull();
  say(a, { type: 'playStatus', status: 'passed', steps: [] });
  await flush();
  expect([a, b, c].map(srcOf)).toEqual(['a', 'b', null]);
  say(b, { type: 'storyError', message: 'no' });
  await flush();
  expect(srcOf(c)).toBe('c');
  say(c, { type: 'playStatus', status: 'failed', steps: [] });
  await flush();
});

test('a frame that is gone holds nobody up, and one that never got its turn does not load', async () => {
  const [a, b, c] = [show('a'), show('b'), show('c')];
  await flush();
  a.remove();
  b.remove();
  await flush(300);
  expect([b, c].map(srcOf)).toEqual([null, 'c']);
  say(c, { type: 'playStatus', status: 'passed', steps: [] });
  await flush();
});

test('the focus goes back to where it was', async () => {
  const button = document.createElement('button');
  document.body.append(button);
  button.focus();
  const frame = show('a');
  await flush();
  frame.tabIndex = 0;
  frame.focus();
  say(frame, { type: 'playStatus', status: 'passed', steps: [] });
  await flush();
  expect(document.activeElement).toBe(button);
});
