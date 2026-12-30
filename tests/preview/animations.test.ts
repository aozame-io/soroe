/** What a story still moves is waited for before it is checked. happy-dom has no animations: they are stood in for. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { runAfterEach } from '../../src/story/run/afterEach';
import { animationsEnded } from '../../src/story/run/animations';
import { createContext, prepareStory } from '../../src/story/run/compose';
import { setupDom } from '../support/dom';

setupDom();

type Fake = { playState: string; timeline: unknown; endTime?: number; finished?: Promise<unknown> };
const running = (fakes: () => Fake[]): void => {
  const getAnimations = () =>
    fakes().map(({ playState, timeline, endTime = 100, finished = new Promise(() => {}) }) => ({
      playState,
      timeline,
      finished,
      effect: { getComputedTiming: () => ({ endTime }) },
    }));
  Object.defineProperties(document, {
    timeline: { value: 'clock', configurable: true },
    getAnimations: { value: getAnimations, configurable: true },
  });
};
afterEach(() => {
  Reflect.deleteProperty(document, 'getAnimations');
  Reflect.deleteProperty(document, 'timeline');
});

const ON: Fake = { playState: 'running', timeline: 'clock' };

describe('animationsEnded', () => {
  test('does not wait for what never ends, is paused, or follows the scroll', async () => {
    running(() => [
      { ...ON, endTime: Infinity },
      { ...ON, playState: 'paused' },
      { ...ON, timeline: 'scroll' },
    ]);
    const start = performance.now();
    await animationsEnded();
    expect(performance.now() - start).toBeLessThan(1000);
  });
  test('waits for one that another one starts, and for one that is cancelled', async () => {
    const first = Promise.withResolvers<undefined>();
    const second = Promise.withResolvers<undefined>();
    let now: Fake[] = [{ ...ON, finished: first.promise }];
    running(() => now);
    let isOver = false;
    const all = (async () => {
      await animationsEnded();
      isOver = true;
    })();
    now = [{ ...ON, finished: second.promise }];
    first.resolve(undefined);
    await Bun.sleep(5);
    expect(isOver).toBe(false);
    now = [];
    second.reject(new Error('cancelled'));
    await all;
    expect(isOver).toBe(true);
  });
  test('looks again itself: what is in a closed <details> ends without a word', async () => {
    let now = [ON];
    running(() => now);
    const start = performance.now();
    const all = animationsEnded();
    now = [];
    await all;
    expect(performance.now() - start).toBeLessThan(2000);
  });
  test('gives up after a while', async () => {
    running(() => [ON]);
    await animationsEnded(10);
  });
  test('sees what moves in a shadow root', async () => {
    running(() => []);
    const host = document.createElement('div');
    document.body.append(host);
    const getAnimations = mock(() => []);
    Object.assign(host.attachShadow({ mode: 'open' }), { getAnimations });
    await animationsEnded();
    expect(getAnimations).toHaveBeenCalledTimes(1);
    host.remove();
  });
});

test('`afterEach` runs when the story has come to rest', async () => {
  const end = Promise.withResolvers<undefined>();
  let now: Fake[] = [{ ...ON, finished: end.promise }];
  running(() => now);
  const afterEachHook = mock();
  const prepared = prepareStory('B', { afterEach: afterEachHook }, { title: 'A' });
  const all = runAfterEach(prepared, createContext(prepared, {}, {}, document.body));
  await Bun.sleep(5);
  expect(afterEachHook).not.toHaveBeenCalled();
  now = [];
  end.resolve(undefined);
  await all;
  expect(afterEachHook).toHaveBeenCalledTimes(1);
});
