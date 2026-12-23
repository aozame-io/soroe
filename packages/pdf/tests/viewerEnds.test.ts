/** The pages in what scrolls (src/viewer.ts): pages of several sizes, failures, and the end of a viewer. */
import { describe, expect, test } from 'bun:test';

import { flush, setupDom } from '../../../tests/dom';
import { PdfError } from '../src/engine';
import type { PageSize, PdfZoom } from '../src/layout';
import type { Viewer, ViewerOptions, ViewerState } from '../src/viewer';
import { a4, fakeEngine, type Fake } from './fakeEngine';
import { boxesOf, lastState, openOn, paintedOf, sizeOf, viewerStage } from './viewerStage';

setupDom();
const stage = viewerStage();

const state = (): ViewerState => lastState(stage);
const open = (fake: Fake, options: Partial<ViewerOptions> = {}): Promise<Viewer> =>
  openOn(stage, fake, options);
const boxes = (): HTMLElement[] => boxesOf(stage);
const painted = (): number[] => paintedOf(stage);

describe('pages of several sizes', () => {
  const MIXED: PageSize[] = [
    { width: 794, height: 1123 },
    { width: 794, height: 1123 },
    { width: 1123, height: 794 },
    { width: 794, height: 1123 },
  ];

  test('a page gets its own size when it is read, and the scale stays that of the first page', async () => {
    const made = await open(fakeEngine(MIXED), { zoom: 'width' });
    const scale = 776 / 794;
    // Until it is read, every page is taken to be like the first
    expect(sizeOf(boxes()[2])).toBe(sizeOf(boxes()[0]));
    made.goTo(3);
    await flush();
    expect(state().scale).toBeCloseTo(scale, 5);
    expect(sizeOf(boxes()[2])).toBe(`${Math.floor(1123 * scale)}px × ${Math.floor(794 * scale)}px`);
    expect(sizeOf(boxes()[3])).toBe(sizeOf(boxes()[0]));
  });

  test('what is in the window does not move when a page above it turns out shorter', async () => {
    const made = await open(fakeEngine(MIXED));
    made.goTo(4);
    const before = stage.scroller.scrollTop;
    await flush();
    // Page 3 is 329 shorter than it was taken to be
    expect(stage.scroller.scrollTop).toBe(before - (1123 - 794));
    expect(state().page).toBe(4);
  });
});

describe('when something fails', () => {
  test('a file that cannot be opened: the kind of the failure, no pages, and the error for the app', async () => {
    const fake = fakeEngine(a4(3), { fails: new PdfError('missing', new Error('404')) });
    await open(fake);
    expect(state()).toMatchObject({ status: 'error', error: 'missing', pages: 0 });
    expect(boxes()).toHaveLength(0);
    expect(stage.errors.map((error) => `${error.kind}: ${error.message}`)).toEqual([
      'missing: 404',
    ]);
  });

  test('an error of an unknown kind is still a PdfError', async () => {
    await open(fakeEngine(a4(3), { fails: 'broken pipe' }));
    expect(state().error).toBe('unknown');
    expect(stage.errors[0]).toBeInstanceOf(PdfError);
    expect(stage.errors[0]?.message).toBe('broken pipe');
  });

  test('retry opens the file again', async () => {
    const fake = fakeEngine(a4(3), { fails: new PdfError('network', 'offline') });
    const made = await open(fake);
    made.retry();
    expect(state()).toMatchObject({ status: 'loading', error: undefined });
    await flush();
    expect(fake.opened).toEqual(['report.pdf', 'report.pdf']);
    expect(state().status).toBe('error');
  });

  test('a page that cannot be painted says so in its place, and the others are painted', async () => {
    const made = await open(fakeEngine(a4(3), { broken: [2] }));
    expect(painted()).toEqual([1]);
    expect(boxes()[1]?.querySelector('p')?.textContent).toBe('Not shown');
    expect(boxes()[1]?.querySelector('button')?.textContent).toBe('Again');
    made.setLabels({
      page: (page) => `${page} ページ`,
      failed: '表示できません',
      retry: 'もう一度',
      link: (page) => `${page} ページへ移動`,
    });
    expect(boxes()[1]?.querySelector('p')?.textContent).toBe('表示できません');
    expect(boxes()[1]?.querySelector('button')?.textContent).toBe('もう一度');
    expect(boxes()[1]?.getAttribute('aria-label')).toBe('2 ページ');
  });

  test('the button of a page that could not be painted paints that page once more, and only that page', async () => {
    const broken = [2];
    const fake = fakeEngine(a4(3), { broken });
    await open(fake);
    expect(painted()).toEqual([1]);
    // Still broken: it says so again
    boxes()[1]?.querySelector('button')?.click();
    await flush();
    expect(painted()).toEqual([1]);
    expect(boxes()[1]?.querySelector('p')?.textContent).toBe('Not shown');
    // What was wrong is over (the connection is back, say)
    broken.length = 0;
    boxes()[1]?.querySelector('button')?.click();
    await flush();
    expect(painted()).toEqual([1, 2]);
    expect(boxes()[1]?.querySelector('button')).toBeNull();
    expect(fake.opened).toHaveLength(1);
    expect(fake.drawn.filter((page) => page === 1)).toHaveLength(1);
  });

  test('there is no file to save before one is open', async () => {
    const made = await open(fakeEngine(a4(3), { held: true }));
    await expect(made.data()).rejects.toThrow('no file is open');
  });
});

describe('the bytes and the end', () => {
  test('data gives the bytes of the open file', async () => {
    const made = await open(fakeEngine(a4(1), { bytes: new Uint8Array([1, 2, 3]) }));
    expect([...(await made.data())]).toEqual([1, 2, 3]);
  });

  test('destroy gives up what is under way, closes the file and leaves the element empty', async () => {
    const fake = fakeEngine(a4(5), { slow: true });
    const made = await open(fake);
    made.destroy();
    stage.viewer = undefined;
    // The two pages that were being painted
    expect(fake.cancelled).toContain(1);
    expect(fake.cancelled).toContain(2);
    expect(fake.closed).toBe(1);
    expect(stage.scroller.children).toHaveLength(0);
    const count = stage.states.length;
    stage.scroller.dispatchEvent(new Event('scroll'));
    stage.scroller.dispatchEvent(new KeyboardEvent('keydown', { key: '+' }));
    made.retry();
    await flush(40);
    expect(stage.states).toHaveLength(count);
  });

  test('a stage.viewer that is destroyed while the file is on its way closes the file when it comes', async () => {
    const fake = fakeEngine(a4(5), { held: true });
    const made = await open(fake);
    made.destroy();
    stage.viewer = undefined;
    fake.arrive();
    await flush();
    expect(fake.closed).toBe(1);
    expect(stage.scroller.querySelectorAll('.page')).toHaveLength(0);
  });

  test('while text is selected with the pointer, the list says so', async () => {
    await open(fakeEngine(a4(2)));
    const list = stage.scroller.querySelector('.list');
    list?.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(list?.classList.contains('selecting')).toBe(true);
    document.dispatchEvent(new Event('pointerup'));
    expect(list?.classList.contains('selecting')).toBe(false);
  });

  test('the same zoom or page again changes nothing', async () => {
    const made = await open(fakeEngine(a4(2)));
    const count = stage.states.length;
    const same: PdfZoom = 1;
    made.setZoom(same);
    made.goTo(1);
    expect(stage.states).toHaveLength(count);
  });
});
