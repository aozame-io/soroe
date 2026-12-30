/** The canvas's half of scrolling together with the version it is compared with. */
import { beforeAll, beforeEach, expect, test } from 'bun:test';

import { fakeWindow, setupDom } from '../support/dom';

setupDom('<div id="storybook-root"></div>');

const manager = fakeWindow();
let height = 1000;
let resized = (): void => undefined;
let observing = 0;

const send = (data: unknown, source: unknown = manager.win): void => {
  globalThis.dispatchEvent(
    new MessageEvent('message', { data, source: source as MessageEventSource }),
  );
};
/** What a browser does: stop at the end of the page, then tell. */
const scrollTo = (y: number): void => {
  const to = Math.min(y, height - 100);
  if (to === globalThis.scrollY) return;
  Object.defineProperty(globalThis, 'scrollY', { configurable: true, value: to });
  globalThis.dispatchEvent(new Event('scroll'));
};

beforeAll(async () => {
  const page = document.documentElement;
  Object.defineProperty(page, 'scrollHeight', { configurable: true, get: () => height });
  Object.defineProperty(page, 'clientHeight', { configurable: true, value: 100 });
  Object.defineProperty(globalThis, 'scrollX', { configurable: true, value: 0 });
  Object.assign(globalThis, {
    scrollTo: ({ top }: { top: number }) => scrollTo(top),
    ResizeObserver: class {
      constructor(fn: () => void) {
        resized = fn;
      }
      observe(): void {
        observing += 1;
      }
      disconnect(): void {
        observing = 0;
      }
    },
  });
  const { shareScroll } = await import('../../src/ui/preview/scroll');
  shareScroll(manager.win);
});

beforeEach(() => {
  height = 1000;
  send({ soroeScroll: null });
  scrollTo(0);
  manager.posted.length = 0;
});

test('says nothing until the manager asks, and listens to nobody else', () => {
  scrollTo(50);
  send({ soroeScroll: { x: 0, y: 300 } }, globalThis.window);
  send({ other: true });
  expect(globalThis.scrollY).toBe(50);
  expect(manager.posted).toEqual([]);
});

test('follows without echoing, and reports what the user scrolls', () => {
  send({ soroeScroll: { x: 0, y: 300 } });
  expect(globalThis.scrollY).toBe(300);
  expect(manager.posted).toEqual([]);
  scrollTo(420);
  expect(manager.posted).toEqual([{ soroeScroll: { x: 0, y: 420 } }]);
});

test('a page that is too short does not pull the longer one back, and catches up', () => {
  height = 250;
  send({ soroeScroll: { x: 0, y: 300 } });
  expect(globalThis.scrollY).toBe(150);
  expect(manager.posted).toEqual([]);
  height = 1000; // the story has rendered
  resized();
  expect(globalThis.scrollY).toBe(300);
  expect(manager.posted).toEqual([]);
});

test('stops when told', () => {
  send({ soroeScroll: { x: 0, y: 10 } });
  expect(observing).toBeGreaterThan(0);
  send({ soroeScroll: null });
  expect(observing).toBe(0);
  scrollTo(80);
  expect(manager.posted).toEqual([]);
});
