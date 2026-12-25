/**
 * The page side of the visual tests (src/client/preview/visual.ts), on a hand-made stand-in for the
 * few DOM pieces it touches: the root, its descendants' boxes, `<style>`, fonts and animation frames.
 * The real thing runs in Chrome in tests/runner/visualRunner.test.ts.
 */
import { afterAll, beforeAll, beforeEach, expect, spyOn, test } from 'bun:test';

type Box = {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
};

const box = (left: number, top: number, width: number, height: number): Box => ({
  left,
  top,
  right: left + width,
  bottom: top + height,
  width,
  height,
});

class FakeElement {
  id = '';
  textContent = '';
  rect = box(0, 0, 0, 0);
  children: FakeElement[] = [];
  scrollWidth = 0;
  scrollHeight = 0;
  decode: (() => Promise<void>) | undefined;
  removed = false;
  getBoundingClientRect(): Box {
    return this.rect;
  }
  querySelectorAll(selector: string): FakeElement[] {
    return selector === 'img' ? this.children.filter((c) => c.decode !== undefined) : this.children;
  }
  remove(): void {
    this.removed = true;
    styles.delete(this.id);
  }
}

const root = new FakeElement();
const styles = new Map<string, FakeElement>();
const dataset: Record<string, string> = {};

const ignored: FakeElement[] = [];
/** What else is in <body>. */
const beside: FakeElement[] = [];
const fakeDocument = {
  body: { dataset, children: beside },
  documentElement: { clientWidth: 800, clientHeight: 600 },
  get images(): FakeElement[] {
    return root.querySelectorAll('img');
  },
  querySelectorAll(selector: string): FakeElement[] {
    return selector === '.ad,.clock' ? ignored : [];
  },
  fonts: { ready: Promise.resolve() },
  head: {
    append(el: FakeElement): void {
      styles.set(el.id, el);
    },
  },
  createElement: (): FakeElement => new FakeElement(),
  querySelector(selector: string): FakeElement | null {
    if (selector === '#storybook-root') return root;
    if (selector.startsWith('#')) return styles.get(selector.slice(1)) ?? null;
    if (selector.includes('(')) throw new SyntaxError(`bad selector ${selector}`);
    return null;
  },
};

const saved = new Map<string, unknown>();
const globals: Record<string, unknown> = {
  document: fakeDocument,
  HTMLElement: FakeElement,
  DOMRect: function rect(left: number, top: number, width: number, height: number) {
    return box(left, top, width, height);
  },
  // oxlint-disable-next-line promise/prefer-await-to-callbacks -- requestAnimationFrame の形そのもの
  requestAnimationFrame: (cb: () => void) => setTimeout(cb, 0),
  scrollX: 0,
  scrollY: 10,
};

beforeAll(() => {
  Object.entries(globals).forEach(([key, value]) => {
    saved.set(key, Reflect.get(globalThis, key));
    Reflect.set(globalThis, key, value);
  });
});
afterAll(() => {
  saved.forEach((value, key) => {
    Reflect.set(globalThis, key, value);
  });
});
beforeEach(() => {
  root.rect = box(0, 0, 1024, 768);
  root.children = [];
  root.scrollWidth = 0;
  root.scrollHeight = 0;
  delete dataset['layout'];
  styles.clear();
  ignored.length = 0;
  beside.length = 0;
});

const child = (rect: Box, decode?: () => Promise<void>): FakeElement => {
  const el = new FakeElement();
  el.rect = rect;
  el.decode = decode;
  return el;
};

test('captures the content plus a margin, clamped to the root, in page coordinates', async () => {
  const { prepareCapture } = await import('../../src/client/preview/visual');
  root.children = [
    child(box(400, 300, 100, 40)),
    child(box(450, 350, 80, 20)),
    child(box(0, 0, 0, 0)),
  ];
  expect(await prepareCapture()).toEqual({
    x: 384,
    y: 294,
    width: 162,
    height: 102,
    ignore: [],
    busy: false,
  });
});

test('content overflowing the root is kept; the margin is not added past the root', async () => {
  const { prepareCapture } = await import('../../src/client/preview/visual');
  root.rect = box(0, 0, 300, 100);
  root.children = [child(box(0, 0, 280, 90)), child(box(200, 50, 200, 120))];
  // left/top clamp to the root, right/bottom reach the overflowing popover without extra margin
  expect(await prepareCapture()).toEqual({
    x: 0,
    y: 10,
    width: 400,
    height: 170,
    ignore: [],
    busy: false,
  });
});

test('content outside the root at the top or left is kept, unless it was moved off the page', async () => {
  const { prepareCapture } = await import('../../src/client/preview/visual');
  root.rect = box(50, 60, 300, 100);
  root.children = [child(box(60, 70, 100, 30)), child(box(20, 40, 200, 20))];
  expect(await prepareCapture()).toEqual({
    x: 20,
    y: 50,
    width: 216,
    height: 76,
    ignore: [],
    busy: false,
  });
  root.children = [child(box(60, 70, 100, 30)), child(box(-9999, 70, 100, 30))];
  expect(await prepareCapture()).toEqual({
    x: 50,
    y: 70,
    width: 126,
    height: 56,
    ignore: [],
    busy: false,
  });
});

test('what the story put beside its root (a dialog in <body>) is captured too', async () => {
  const { prepareCapture } = await import('../../src/client/preview/visual');
  root.rect = box(0, 0, 800, 20);
  root.children = [child(box(0, 0, 60, 20))];
  const dialog = child(box(300, 200, 300, 150));
  dialog.children = [child(box(310, 340, 100, 40))];
  // Text for screen readers is cut to 1px, whatever is in it
  const announcer = child(box(700, 500, 1, 1));
  announcer.children = [child(box(700, 500, 90, 20))];
  const own = child(box(0, 0, 800, 600));
  own.id = 'error-display';
  beside.push(root, dialog, announcer, own);
  expect(await prepareCapture()).toEqual({
    x: 0,
    y: 10,
    width: 616,
    height: 380,
    ignore: [],
    busy: false,
  });
});

test('fullscreen stories capture the whole viewport, empty ones the root', async () => {
  const { prepareCapture } = await import('../../src/client/preview/visual');
  dataset['layout'] = 'fullscreen';
  root.children = [child(box(10, 10, 20, 20))];
  expect(await prepareCapture()).toEqual({
    x: 0,
    y: 0,
    width: 1024,
    height: 778,
    ignore: [],
    busy: false,
  });
  root.rect = box(0, -10, 800, 20);
  expect(await prepareCapture()).toEqual({
    x: 0,
    y: 0,
    width: 800,
    height: 600,
    ignore: [],
    busy: false,
  });
  delete dataset['layout'];
  root.children = [];
  root.rect = box(0, 0, 0, 0);
  root.scrollHeight = 0;
  expect(await prepareCapture()).toEqual({
    x: 0,
    y: 10,
    width: 1,
    height: 1,
    ignore: [],
    busy: false,
  });
});

test('freezes motion, paints masks, skips bad selectors, waits for images, cleans up', async () => {
  const { endCapture, prepareCapture } = await import('../../src/client/preview/visual');
  const warn = spyOn(console, 'warn').mockImplementation(() => undefined);
  let decoded = 0;
  root.children = [
    child(box(0, 0, 10, 10), async () => {
      decoded += 1;
    }),
    child(box(0, 0, 10, 10), async () => {
      throw new Error('broken image');
    }),
  ];
  await prepareCapture({ mask: ['.clock', '::bad('] });
  const style = styles.get('soroe-visual-test');
  expect(style?.textContent).toContain('animation-duration:0s!important');
  expect(style?.textContent).toContain('.clock{background:#ff00ff!important');
  expect(style?.textContent).toContain('.clock *{visibility:hidden!important}');
  expect(style?.textContent).not.toContain('::bad(');
  expect(warn).toHaveBeenCalledTimes(1);
  expect(decoded).toBe(1);

  // the same <style> is reused, and only invalid selectors leave no mask
  await prepareCapture({ mask: ['::bad('] });
  expect(styles.size).toBe(1);
  expect(styles.get('soroe-visual-test')?.textContent).not.toContain('#ff00ff');

  endCapture();
  expect(styles.size).toBe(0);
  warn.mockRestore();
});

test('cropToViewport captures the viewport; ignored elements come back relative to the area', async () => {
  const { prepareCapture } = await import('../../src/client/preview/visual');
  const warn = spyOn(console, 'warn').mockImplementation(() => undefined);
  root.children = [child(box(400, 300, 100, 40))];
  ignored.push(child(box(410, 305, 20, 10)), child(box(0, 0, 0, 0)));
  // scrollY is 10: page coordinates, and the ignored box relative to the captured area
  expect(
    await prepareCapture({ cropToViewport: true, ignore: ['.ad', '.clock', '::bad('] }),
  ).toEqual({
    x: 0,
    y: 10,
    width: 800,
    height: 600,
    ignore: [{ x: 410, y: 305, width: 20, height: 10 }],
    busy: false,
  });
  const fitted = await prepareCapture({ ignore: ['.ad', '.clock'] });
  expect(fitted.ignore).toEqual([{ x: 26, y: 21, width: 20, height: 10 }]);
  expect(warn).toHaveBeenCalledTimes(1);
  warn.mockRestore();
});
