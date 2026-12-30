/** The canvas keeps the last story until the next one is drawn (happy-dom has no view transitions: a stand-in). */
import { afterEach, beforeAll, beforeEach, expect, test } from 'bun:test';

import type { Page, Steady } from '../../src/ui/preview/steady';
import { setupDom } from '../support/dom';

setupDom();

let steadyScreen: (embedded: boolean) => Steady;
let isSeen: (page: Page) => boolean;
/** Transitions that were started, and how many of them were skipped (the page is painted again). */
let started = 0;
let skipped = 0;

/** As a browser: the callback runs in the next frame, or when the transition is skipped before. */
function install(isPainted = true): void {
  Object.assign(document, {
    startViewTransition: (update: () => Promise<unknown>) => {
      started += 1;
      let called = false;
      const call = (): void => {
        if (!called) void update();
        called = true;
      };
      if (isPainted) setTimeout(call, 5);
      return {
        ready: Promise.reject(new Error('skipped')),
        finished: Promise.resolve(),
        skipTransition: () => {
          skipped += 1;
          setTimeout(call, 0);
        },
      };
    },
  });
}

beforeAll(async () => {
  ({ steadyScreen, isSeen } = await import('../../src/ui/preview/steady'));
});

/** The element of the frame around this page (happy-dom has no such property). */
const putIn = (frameElement: Window['frameElement']): void => {
  Object.defineProperty(globalThis.window, 'frameElement', {
    configurable: true,
    value: frameElement,
  });
};

beforeEach(() => {
  putIn(null);
});

afterEach(() => {
  started = 0;
  skipped = 0;
  Reflect.deleteProperty(document, 'startViewTransition');
});

type Place = { visible?: boolean; box?: [x: number, y: number, w: number, h: number] };

/** A page in a frame at `place` of `parent`, or of a page without a frame; each window is 1000 × 800. */
function framed({ visible = true, box = [0, 0, 300, 200] }: Place, parent?: Page): Page {
  const size = { innerWidth: 1000, innerHeight: 800 };
  const frame = Object.assign(document.createElement('iframe'), {
    checkVisibility: () => visible,
    getBoundingClientRect: () => new DOMRect(...box),
  });
  const outer: Page = parent ?? { ...size, frameElement: null, parent: globalThis.window };
  return { ...size, frameElement: frame, parent: outer };
}

test('the page is painted again once the story is drawn', async () => {
  install();
  const steady = steadyScreen(true);
  await steady.hold('story');
  steady.heard({ type: 'storiesUpdated' });
  await Bun.sleep(40);
  expect({ started, skipped }).toEqual({ started: 1, skipped: 0 });
  steady.heard({ type: 'storyRendered', id: 'a--b', ms: 1 });
  await Bun.sleep(40);
  expect(skipped).toBe(1);
});

test('a story chosen before the last one was shown goes on with the same hold', async () => {
  install();
  const steady = steadyScreen(true);
  await steady.hold('story');
  steady.heard({ type: 'storyRendered', id: 'a--b', ms: 1 });
  await steady.hold('docs');
  await Bun.sleep(60);
  expect({ started, skipped }).toEqual({ started: 1, skipped: 0 });
  steady.heard({ type: 'docsRendered', id: 'a--docs', ms: 1 });
  await Bun.sleep(40);
  expect(skipped).toBe(1);
});

test('a story that takes long, or a page that is not painted, does not wait for ever', async () => {
  install(false);
  await steadyScreen(true).hold('story');
  expect(skipped).toBe(1);
});

test('nothing is held on a page of its own, or without view transitions', async () => {
  await steadyScreen(true).hold('story');
  install();
  await steadyScreen(false).hold('story');
  expect(started).toBe(0);
});

test.each<[string, Place, boolean]>([
  ['in view', {}, true],
  ['partly in view', { box: [-299, 799, 300, 200] }, true],
  ['hidden', { visible: false }, false],
  ['without a size', { box: [0, 0, 0, 200] }, false],
  ['below the window', { box: [0, 800, 300, 200] }, false],
  ['above the window', { box: [0, -200, 300, 200] }, false],
  ['beside the window', { box: [1000, 0, 300, 200] }, false],
])('a page in a frame %s: seen or not', (_, place, seen) => {
  expect(isSeen(framed(place))).toBe(seen);
  // Also when that frame is the one around the frame of the page
  expect(isSeen(framed({}, framed(place)))).toBe(seen);
});

test('nothing is held in a frame that is not painted: Firefox would never paint the tab again', async () => {
  install();
  putIn(framed({ visible: false }).frameElement);
  await steadyScreen(true).hold('story');
  expect(started).toBe(0);
});
