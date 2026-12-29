/** The canvas keeps the last story until the next one is drawn (happy-dom has no view transitions: a stand-in). */
import { afterEach, beforeAll, expect, test } from 'bun:test';

import type { Steady } from '../../src/client/preview/steady';
import { setupDom } from '../dom';

setupDom();

let steadyScreen: (embedded: boolean) => Steady;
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
  ({ steadyScreen } = await import('../../src/client/preview/steady'));
});

afterEach(() => {
  started = 0;
  skipped = 0;
  Reflect.deleteProperty(document, 'startViewTransition');
});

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
