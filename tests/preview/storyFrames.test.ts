/** `storyFrame()`'s iframes: lazy, and one at a time for stories with a play function (happy-dom). */
import { afterEach, beforeAll, expect, spyOn, test } from 'bun:test';

import type {
  lazyFrame as LazyFrame,
  walkFrame as WalkFrame,
} from '../../src/client/preview/embedded/storyFrames';
import { flush, ORIGIN, setupDom } from '../dom';

setupDom();

/** Stands in for the browser's: a test says when an element comes into view. */
const inView = new Map<Element, () => void>();
let lazyFrame: typeof LazyFrame;
let walkFrame: typeof WalkFrame;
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
  ({ lazyFrame, walkFrame } = await import('../../src/client/preview/embedded/storyFrames'));
});
afterEach(() => {
  document.body.replaceChildren();
});

const srcOf = (f: HTMLIFrameElement): string | null => f.getAttribute('src');
/** What the page told the story in each frame to do. */
const told = new Map<HTMLIFrameElement, unknown[]>();
/** happy-dom gives an iframe no window of its own. */
const withWindow = (frame: HTMLIFrameElement): HTMLIFrameElement => {
  const list: unknown[] = [];
  told.set(frame, list);
  Object.defineProperties(frame, {
    contentWindow: {
      value: {
        postMessage: ({ action, index }: { action: string; index?: number }) =>
          list.push(index === undefined ? action : [action, index]),
      },
    },
    contentDocument: { value: document },
  });
  document.body.append(frame);
  return frame;
};
const show = (src: string, until?: number): HTMLIFrameElement => {
  const frame = withWindow(lazyFrame(src, true, until));
  inView.get(frame)?.();
  return frame;
};
const say = (from: HTMLIFrameElement, msg: object): void => {
  const data = { soroe: true, id: 'a', ...msg };
  globalThis.dispatchEvent(
    new MessageEvent('message', { data, origin: ORIGIN, source: from.contentWindow }),
  );
};
const sayPlay = async (
  from: HTMLIFrameElement,
  status: string,
  steps: object[] = [],
): Promise<void> => {
  say(from, { type: 'playStatus', status, steps });
  await flush();
};
/** As an embedded story: it says that it waits, then it is drawn. */
const opens = async (frame: HTMLIFrameElement): Promise<void> => {
  await sayPlay(frame, 'paused');
  expect(told.get(frame)).toEqual([]);
  say(frame, { type: 'storyRendered', ms: 1 });
  await flush();
};

test('a story without a play function is left to the browser', () => {
  const frame = lazyFrame('one', false);
  expect([srcOf(frame), frame.loading]).toEqual(['one', 'lazy']);
});

test('stories that play wait for each other, in the order they came into view', async () => {
  const [a, b, c] = [show('a'), show('b'), show('c')];
  await flush();
  expect([a, b, c].map(srcOf)).toEqual(['a&embed=true', null, null]);
  await opens(a);
  expect(told.get(a)).toEqual(['end']);
  await sayPlay(a, 'running');
  await sayPlay(b, 'passed');
  await sayPlay(a, 'paused');
  expect(srcOf(b)).toBeNull();
  await sayPlay(a, 'passed');
  expect([b, c].map(srcOf)).toEqual(['b&embed=true', null]);
  say(b, { type: 'storyError', message: 'no' });
  await flush();
  expect(told.get(b)).toEqual([]);
  expect(srcOf(c)).toBe('c&embed=true');
  await opens(c);
  await sayPlay(c, 'failed');
});

test('a story can stop on its way, or before its first interaction', async () => {
  const [a, b, c] = [show('a', 2), show('b', 0), show('c', 1)];
  await flush();
  await opens(a);
  expect(told.get(a)).toEqual([['goto', 2]]);
  await sayPlay(a, 'paused');
  await opens(b);
  expect(told.get(b)).toEqual([]);
  // One that draws itself in its play function runs up to there: nothing else says that it is drawn
  await sayPlay(c, 'running');
  await sayPlay(c, 'paused');
  expect(told.get(c)).toEqual([['goto', 1]]);
  await sayPlay(c, 'passed');
});

test('a walk stops before the first interaction and after each', async () => {
  const frame = withWindow(document.createElement('iframe'));
  const seen: string[][] = [];
  const walk = walkFrame(frame, 'a', ({ done, document: page }) => {
    expect(page).toBe(document);
    seen.push(done);
  });
  await flush();
  const ahead = { label: 'three', status: 'pending', depth: 0 };
  const [one, two] = ['one', 'two'].map((label) => ({ label, status: 'passed', depth: 0 }));
  await opens(frame);
  await sayPlay(frame, 'paused', [one ?? {}, ahead]);
  await sayPlay(frame, 'passed', [one ?? {}, two ?? {}]);
  expect(await walk).toEqual({ status: 'passed' });
  expect(seen).toEqual([[], ['one'], ['one', 'two']]);
  expect(told.get(frame)).toEqual(['next', 'next']);
});

test('a visitor that fails ends its walk, and not the turns after it', async () => {
  const log = spyOn(console, 'error').mockImplementationOnce(() => undefined);
  const frame = withWindow(document.createElement('iframe'));
  const walk = walkFrame(frame, 'a', () => {
    throw new Error('no');
  });
  await flush();
  await opens(frame);
  expect(await walk).toEqual({ status: 'stopped', error: 'visit() threw an error.' });
  expect(log.mock.lastCall?.[1]).toEqual(new Error('no'));
});

test('a walk says why the play function failed', async () => {
  const frame = withWindow(document.createElement('iframe'));
  const seen: string[][] = [];
  const walk = walkFrame(frame, 'a', ({ done }) => {
    seen.push(done);
  });
  await flush();
  await opens(frame);
  say(frame, {
    type: 'playStatus',
    status: 'failed',
    steps: [{ label: 'one', status: 'failed', depth: 0 }],
    error: 'No button',
  });
  expect(await walk).toEqual({ status: 'failed', error: 'No button' });
  // The page where it failed is visited as well
  expect(seen).toEqual([[], ['one']]);
});

test('a story that cannot be drawn is not visited', async () => {
  const frame = withWindow(document.createElement('iframe'));
  let visits = 0;
  const walk = walkFrame(frame, 'a', () => {
    visits += 1;
  });
  await flush();
  await sayPlay(frame, 'paused');
  say(frame, { type: 'storyError', message: 'No data' });
  expect(await walk).toEqual({ status: 'failed', error: 'No data' });
  expect(visits).toBe(0);
});

test('a walk whose frame is taken away says so', async () => {
  const frame = withWindow(document.createElement('iframe'));
  const walk = walkFrame(frame, 'a', () => undefined);
  await flush();
  await opens(frame);
  frame.remove();
  expect(await walk).toEqual({
    status: 'stopped',
    error: 'The iframe was removed from the page.',
  });
});

test('a frame that is gone holds nobody up, and one that never got its turn does not load', async () => {
  const [a, b, c] = [show('a'), show('b'), show('c')];
  await flush();
  a.remove();
  b.remove();
  await flush(300);
  expect([b, c].map(srcOf)).toEqual([null, 'c&embed=true']);
  c.remove();
  await flush(300);
});

test('the focus goes back to where it was, and scrolls only inside the story', async () => {
  const button = document.createElement('button');
  document.body.append(button);
  button.focus();
  const focus = spyOn(HTMLElement.prototype, 'focus');
  const frame = show('a');
  await flush();
  await opens(frame);
  frame.tabIndex = 0;
  frame.focus();
  await sayPlay(frame, 'passed');
  expect(document.activeElement).toBe(button);
  expect(focus.mock.calls).toEqual([[{ preventScroll: true }], [{ preventScroll: true }]]);
  focus.mockRestore();
});
