/** The pages in what scrolls (src/viewer.ts), with an engine that reads no PDF: what is painted, kept and said. */
import { describe, expect, test } from 'bun:test';

import { flush, setupDom } from '../../../tests/dom';
import type { Viewer, ViewerOptions, ViewerState } from '../src/viewer';
import { a4, fakeEngine, type Fake } from './fakeEngine';
import {
  boxesOf,
  lastState,
  openOn,
  paintedOf,
  scrollOn,
  sized,
  sizeOf,
  viewerStage,
} from './viewerStage';

setupDom();
const stage = viewerStage();

const state = (): ViewerState => lastState(stage);
const open = (fake: Fake, options: Partial<ViewerOptions> = {}): Promise<Viewer> =>
  openOn(stage, fake, options);
const scrollTo = (top: number): Promise<void> => scrollOn(stage, top);
const boxes = (): HTMLElement[] => boxesOf(stage);
const painted = (): number[] => paintedOf(stage);

describe('opening a file', () => {
  test('every page has a box of its size and a name, and only those near the window are painted', async () => {
    const fake = fakeEngine(a4(40));
    await open(fake);
    expect(state()).toMatchObject({ status: 'ready', pages: 40, page: 1, scale: 1, progress: 1 });
    expect(boxes()).toHaveLength(40);
    expect(sizeOf(boxes()[0])).toBe('794px × 1123px');
    expect(boxes()[2]?.getAttribute('role')).toBe('group');
    expect(boxes()[2]?.getAttribute('aria-label')).toBe('Page 3');
    // The page in the window and the one after it
    expect(painted()).toEqual([1, 2]);
    expect(fake.drawn).toEqual([1, 2]);
    const canvas = boxes()[0]?.querySelector('canvas');
    expect(canvas?.getAttribute('aria-hidden')).toBe('true');
    expect(boxes()[0]?.querySelector('.text span')?.textContent).toBe('Text of page 1');
    expect(boxes()[0]?.querySelector('.text > .end')).not.toBeNull();
  });

  test('it says how much has arrived while the file is on its way', async () => {
    const fake = fakeEngine(a4(3), { held: true });
    await open(fake);
    // It starts as loading, which is what the app shows before any state
    expect(stage.states).toEqual([]);
    expect(boxes()).toHaveLength(0);
    fake.arrive();
    await flush();
    expect(stage.states.map((s) => `${s.status} ${s.progress ?? '-'}`)).toEqual([
      'loading 0.5',
      'ready 1',
    ]);
  });

  test('it starts at the page and the zoom it is given', async () => {
    await open(fakeEngine(a4(40)), { page: 12, zoom: 0.5 });
    expect(state()).toMatchObject({ page: 12, scale: 0.5, zoom: 0.5 });
    expect(sizeOf(boxes()[0])).toBe('397px × 561px');
    // 11 pages of 561 with their gaps above it; the gap above the page itself stays in sight
    expect(stage.scroller.scrollTop).toBe(11 * (561 + 12));
    expect(painted()).toEqual([11, 12, 13, 14]);
  });

  test('a page number past the end is the last page', async () => {
    await open(fakeEngine(a4(3)), { page: 99 });
    expect(state().page).toBe(3);
  });

  test('a canvas has the pixels of the screen, and fewer when the page would be too large for a phone', async () => {
    Object.defineProperty(globalThis, 'devicePixelRatio', { value: 3, configurable: true });
    const fake = fakeEngine(a4(1));
    const made = await open(fake);
    expect(boxes()[0]?.querySelector('canvas')?.width).toBe(794 * 3);
    made.setZoom(5);
    await flush(200);
    const canvas = boxes()[0]?.querySelector('canvas');
    // 3970 × 5615 at three pixels each would be 200 million pixels
    expect((canvas?.width ?? 0) * (canvas?.height ?? 0)).toBeLessThanOrEqual(16_777_216);
    expect(canvas?.width).toBeGreaterThan(3000);
    Object.defineProperty(globalThis, 'devicePixelRatio', { value: 1, configurable: true });
  });
});

describe('scrolling', () => {
  test('paints what comes into the window, and gives up what is far behind', async () => {
    const fake = fakeEngine(a4(40));
    await open(fake);
    await scrollTo(10 * 1135);
    expect(state().page).toBe(11);
    // What is seen (11) and one on each side; the first pages are more than three away
    expect(painted()).toEqual([10, 11, 12]);
    expect(fake.released).toEqual([1, 2]);
    expect(boxes()[0]?.children).toHaveLength(0);
  });

  test('pages a little behind are kept, so that going back shows them at once', async () => {
    const fake = fakeEngine(a4(40));
    await open(fake);
    await scrollTo(3 * 1135);
    expect(painted()).toEqual([1, 2, 3, 4, 5]);
    expect(fake.released).toEqual([]);
  });

  test('the current page is the one that fills most of the window', async () => {
    await open(fakeEngine(a4(40)));
    // 200 of the window's 600 show page 1, the rest page 2
    await scrollTo(1135 - 200);
    expect(state().page).toBe(2);
    await scrollTo(1135 - 400);
    expect(state().page).toBe(1);
  });

  test('a file of thousands of pages keeps a handful of canvases', async () => {
    const fake = fakeEngine(a4(3000));
    const made = await open(fake);
    // oxlint-disable-next-line no-restricted-syntax -- one after the other, as a reader jumps around
    for (const page of [500, 1500, 2999, 7]) {
      made.goTo(page);
      // oxlint-disable-next-line no-await-in-loop -- as above
      await flush();
    }
    expect(state().page).toBe(7);
    expect(stage.scroller.querySelectorAll('canvas').length).toBeLessThanOrEqual(8);
    expect(fake.drawn.length).toBeLessThan(20);
  });
});

describe('turning pages', () => {
  test('goTo scrolls to the top of a page, with the gap above it in sight', async () => {
    const made = await open(fakeEngine(a4(40)));
    made.goTo(5);
    expect(stage.scroller.scrollTop).toBe(4 * 1135);
    expect(state().page).toBe(5);
    made.goTo(0);
    expect(state().page).toBe(1);
    made.goTo(41.4);
    expect(state().page).toBe(40);
    made.goTo(Number.NaN);
    expect(state().page).toBe(1);
  });

  test('a page asked for before the file is there is where it opens', async () => {
    const fake = fakeEngine(a4(40), { held: true });
    const made = await open(fake);
    made.goTo(9);
    fake.arrive();
    await flush();
    expect(state()).toMatchObject({ status: 'ready', page: 9 });
  });
});

describe('zooming', () => {
  test('the boxes change at once, the same place stays at the top, and the pages are painted anew when the scale rests', async () => {
    const fake = fakeEngine(a4(40));
    const made = await open(fake);
    // 561 of 1123 pixels down the sheet of page 6
    await scrollTo(12 + 5 * 1135 + 561);
    fake.drawn.length = 0;
    made.setZoom(2);
    expect(state()).toMatchObject({ zoom: 2, scale: 2, page: 6 });
    expect(sizeOf(boxes()[0])).toBe('1588px × 2246px');
    // As far down the sheet again: 2246 + 12 for each page above, then 1122 of 2246
    expect(stage.scroller.scrollTop).toBe(12 + 5 * 2258 + 1122);
    expect(fake.drawn).toEqual([]);
    await flush(200);
    expect(fake.scales.findLast(([page]) => page === 6)).toEqual([6, 2]);
  });

  test('"width" fits the first page between the gaps, "page" shows it whole', async () => {
    const made = await open(fakeEngine(a4(4)), { zoom: 'width' });
    // 800 less a gap of 12 on each side, over 794
    expect(state().scale).toBeCloseTo(776 / 794, 5);
    expect(boxes()[0]?.style.width).toBe('776px');
    made.setZoom('page');
    // 600 less the gaps, over 1123
    expect(state().scale).toBeCloseTo(576 / 1123, 5);
    expect(state().zoom).toBe('page');
  });

  test('a fitted zoom follows the size of the viewer', async () => {
    await open(fakeEngine(a4(4)), { zoom: 'width' });
    sized(stage.scroller, 400, 600);
    // What a ResizeObserver would report
    globalThis.dispatchEvent(new Event('resize'));
    stage.viewer?.setZoom('page');
    stage.viewer?.setZoom('width');
    expect(boxes()[0]?.style.width).toBe('376px');
  });

  test('the buttons stop at round scales and at the ends', async () => {
    const made = await open(fakeEngine(a4(2)), { zoom: 'width' });
    made.zoomIn();
    expect(state().zoom).toBe(1);
    made.zoomIn();
    expect(state().zoom).toBe(1.1);
    made.zoomOut();
    made.zoomOut();
    expect(state().zoom).toBe(0.9);
    made.setZoom(99);
    expect(state().zoom).toBe(5);
    made.zoomIn();
    expect(state().zoom).toBe(5);
    made.setZoom(0.01);
    made.zoomOut();
    expect(state().zoom).toBe(0.25);
  });

  test('+ and - zoom while the pages have the keyboard, and not with Ctrl, which zooms the browser', async () => {
    await open(fakeEngine(a4(2)));
    const press = (key: string, more: KeyboardEventInit = {}): boolean =>
      stage.scroller.dispatchEvent(
        new KeyboardEvent('keydown', { key, cancelable: true, ...more }),
      );
    expect(press('+')).toBe(false);
    expect(state().zoom).toBe(1.1);
    expect(press('-')).toBe(false);
    expect(press('-')).toBe(false);
    expect(state().zoom).toBe(0.9);
    expect(press('=')).toBe(false);
    expect(state().zoom).toBe(1);
    expect(press('+', { ctrlKey: true })).toBe(true);
    expect(press('ArrowDown')).toBe(true);
    expect(state().zoom).toBe(1);
  });

  test('a pinch on a trackpad (a wheel with Ctrl) zooms; a plain wheel scrolls', async () => {
    await open(fakeEngine(a4(2)));
    const wheel = ({ ctrlKey = false, ...init }: WheelEventInit): boolean => {
      const event = new WheelEvent('wheel', { cancelable: true, ...init });
      // happy-dom leaves the modifier keys of a wheel event out
      Object.defineProperty(event, 'ctrlKey', { value: ctrlKey });
      return stage.scroller.dispatchEvent(event);
    };
    expect(wheel({ deltaY: 100 })).toBe(true);
    expect(state().zoom).toBe(1);
    expect(wheel({ deltaY: -100, ctrlKey: true })).toBe(false);
    expect(state().scale).toBeGreaterThan(1.5);
    expect(wheel({ deltaY: 100, ctrlKey: true })).toBe(false);
    expect(state().scale).toBeCloseTo(1, 1);
  });
});
