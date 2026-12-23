/** The previews of the grid: which cells get one, and what they are told (happy-dom, without layout). */
import { afterEach, beforeAll, beforeEach, expect, spyOn, test } from 'bun:test';

import type {
  gridFrames as GridFramesOf,
  GridFrames,
} from '../../../src/client/manager/grid/gridFrames';
import type { inkOf as InkOf } from '../../../src/client/manager/grid/gridInk';
import { isRecord } from '../../../src/guards';
import { fakeWindow, flush, deliver, setupDom } from '../../dom';

setupDom();

type Entry = { target: Element; isIntersecting: boolean };
let see: (entries: Entry[]) => void = () => undefined;
let resized: () => void = () => undefined;

let gridFrames: typeof GridFramesOf;
let inkOf: typeof InkOf;
beforeAll(async () => {
  // happy-dom never loads iframe pages and logs each attempt
  const logError = console.error.bind(console);
  spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
    if (!String(args[0]).includes('Iframe page loading is disabled')) logError(...args);
  });
  Object.assign(globalThis, {
    IntersectionObserver: class {
      constructor(run: (entries: Entry[]) => void) {
        see = run;
      }
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    },
    ResizeObserver: class {
      constructor(run: () => void) {
        resized = run;
      }
      observe(): void {}
      disconnect(): void {}
    },
  });
  // Every frame has a window of its own, and a page with a story
  const windows = new WeakMap<HTMLIFrameElement, ReturnType<typeof fakeWindow>>();
  const pages = new WeakMap<HTMLIFrameElement, Document>();
  Object.defineProperties(HTMLIFrameElement.prototype, {
    preview: {
      get(this: HTMLIFrameElement) {
        const known = windows.get(this) ?? fakeWindow();
        windows.set(this, known);
        return known;
      },
    },
    contentWindow: {
      get(this: HTMLIFrameElement) {
        return previewOf(this).win;
      },
    },
    contentDocument: {
      get(this: HTMLIFrameElement) {
        const page = pages.get(this) ?? document.implementation.createHTMLDocument();
        if (!pages.has(this)) page.body.innerHTML = '<div id="storybook-root"><b>Hi</b></div>';
        pages.set(this, page);
        return page;
      },
    },
    src: { set() {}, get: () => '' },
  });
  Object.defineProperties(HTMLElement.prototype, {
    clientWidth: { get: () => 280 },
    clientHeight: { get: () => 210 },
  });
  ({ gridFrames } = await import('../../../src/client/manager/grid/gridFrames'));
  ({ inkOf } = await import('../../../src/client/manager/grid/gridInk'));
});

const previewOf = (frame: HTMLIFrameElement): ReturnType<typeof fakeWindow> =>
  Reflect.get(frame, 'preview') as ReturnType<typeof fakeWindow>;

let root: HTMLElement;
let layer: HTMLElement;
let grid: GridFrames;
let isKnown = true;
const cell = (id: string): HTMLElement => {
  const el = document.createElement('div');
  el.dataset['story'] = id;
  root.append(el);
  return el;
};
const frames = (): HTMLIFrameElement[] => [...layer.querySelectorAll('iframe')];
const say = (i: number, msg: Record<string, unknown>): void => {
  const frame = frames()[i];
  if (frame === undefined) throw new Error(`no frame ${String(i)}`);
  deliver(msg, previewOf(frame).win);
};
/** The stories that frame `i` was asked for, or the types of its other messages. */
const told = (i: number): unknown[] => {
  const frame = frames()[i];
  const posted = frame === undefined ? [] : previewOf(frame).posted;
  return posted.map((msg) => (isRecord(msg) ? (msg['id'] ?? msg['type']) : msg));
};
const isShown = (i: number): boolean => frames()[i]?.parentElement?.style.visibility === '';
const enter = (...cells: HTMLElement[]): void =>
  see(cells.map((target) => ({ target, isIntersecting: true })));
const leave = (...cells: HTMLElement[]): void =>
  see(cells.map((target) => ({ target, isIntersecting: false })));

beforeEach(() => {
  isKnown = true;
  root = document.createElement('div');
  layer = document.createElement('div');
  document.body.append(root, layer);
  grid = gridFrames({
    root,
    layer,
    src: 'iframe.html',
    request: (id) => (isKnown ? { type: 'selectStory', id, viewMode: 'story' } : undefined),
    globals: () => ({}),
  });
});
afterEach(() => {
  grid.stop();
  document.body.replaceChildren();
});

test('only the cells in view get a preview, four at a time while they load', () => {
  const cells = ['a', 'b', 'c', 'd', 'e', 'f'].map(cell);
  grid.update(cells);
  expect(frames()).toHaveLength(0);
  enter(...cells.slice(0, 5));
  expect(frames()).toHaveLength(4);
  say(0, { type: 'previewReady' });
  expect(frames()).toHaveLength(5);
  expect(told(0)).toEqual(['a']);
  expect(told(1)).toEqual([]);
});

test('a preview is hidden until its own story is drawn', () => {
  const a = cell('a');
  grid.update([a]);
  enter(a);
  say(0, { type: 'previewReady' });
  expect(isShown(0)).toBe(false);
  say(0, { type: 'storyRendered', id: 'other', ms: 1 });
  expect(isShown(0)).toBe(false);
  say(0, { type: 'storyRendered', id: 'a', ms: 1 });
  expect(isShown(0)).toBe(true);
});

test('a story that fails is shown, too: the preview says why', () => {
  const a = cell('a');
  grid.update([a]);
  enter(a);
  say(0, { type: 'previewReady' });
  say(0, { type: 'storyError', id: 'a', message: 'no' });
  expect(isShown(0)).toBe(true);
});

test('the preview of a cell that is out of view shows the next one', () => {
  const [a, b] = [cell('a'), cell('b')];
  grid.update([a, b]);
  enter(a);
  say(0, { type: 'previewReady' });
  say(0, { type: 'storyRendered', id: 'a', ms: 1 });
  leave(a);
  enter(b);
  expect(frames()).toHaveLength(1);
  expect(told(0)).toEqual(['a', 'b']);
  expect(isShown(0)).toBe(false);
  // The first story was still being drawn
  say(0, { type: 'storyRendered', id: 'a', ms: 1 });
  expect(isShown(0)).toBe(false);
});

test('other cells: gone ones give their preview back, changed ones show their new story', () => {
  const [a, b] = [cell('a'), cell('b')];
  grid.update([a, b]);
  enter(a, b);
  say(0, { type: 'previewReady' });
  say(1, { type: 'previewReady' });
  a.remove();
  b.dataset['story'] = 'b2';
  const c = cell('c');
  grid.update([b, c]);
  expect(told(1)).toEqual(['b', 'b2']);
  enter(c);
  expect(told(0)).toEqual(['a', 'c']);
  expect(frames()).toHaveLength(2);
});

test('stories wait until the globals are known, and start again when asked or updated', () => {
  isKnown = false;
  const a = cell('a');
  grid.update([a]);
  enter(a);
  say(0, { type: 'previewReady' });
  expect(told(0)).toEqual([]);
  isKnown = true;
  grid.restart();
  say(0, { type: 'storiesUpdated' });
  grid.post({ type: 'setGlobals', globals: { theme: 'dark' } });
  expect(told(0)).toEqual(['a', 'a', 'setGlobals']);
});

test("the story's own viewport decides the size, a page is as wide as a desktop", () => {
  const a = cell('a');
  grid.update([a]);
  enter(a);
  say(0, { type: 'previewReady' });
  const prepared = { type: 'storyPrepared', id: 'a', storyGlobals: {}, parameters: {} };
  say(0, { ...prepared, parameters: { layout: 'fullscreen' } });
  expect(frames()[0]?.style.width).toBe('1024px');
  say(0, { ...prepared, storyGlobals: { viewport: { value: '400-840' } } });
  expect(frames()[0]?.style.transform).toBe('translate(90px, 0px) scale(0.25)');
  say(0, prepared);
  say(0, { type: 'storyRendered', id: 'a', ms: 1 });
  resized();
  expect(frames()[0]?.style.width).toBe('280px');
});

test('leaving the page takes all previews away', async () => {
  const a = cell('a');
  grid.update([a]);
  enter(a);
  grid.stop();
  await flush();
  expect(layer.childElementCount).toBe(0);
});

const rect = (el: Element, x: number, y: number, w: number, h: number): void => {
  el.getBoundingClientRect = () => new DOMRect(x, y, w, h);
};

test('only what can be seen counts as ink, not the boxes around it nor a background', () => {
  const story = document.createElement('div');
  story.innerHTML =
    '<main style="background: white"><section><button></button></section><i style="border: 1px solid"></i></main>';
  document.body.append(story);
  const [main, section, button, i] = ['main', 'section', 'button', 'i'].map((name) => {
    const el = story.querySelector(name);
    if (el === null) throw new Error(name);
    return el;
  });
  if (!main || !section || !button || !i) throw new Error('missing');
  rect(main, 0, 0, 1000, 700);
  rect(section, 0, 0, 1000, 300);
  rect(button, 20, 30, 80, 40);
  rect(i, 20, 90, 200, 10);
  expect(inkOf(story, 700)).toEqual({ left: 20, top: 30, right: 220, bottom: 100 });
  // A smaller box with a color is part of the component
  expect(inkOf(story, 800)?.bottom).toBe(700);
  story.innerHTML = '';
  expect(inkOf(story, 700)).toBeUndefined();
});
