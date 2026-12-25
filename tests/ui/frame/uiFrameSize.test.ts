/** The size of a frame: its box, the page shown smaller, and following the height of the page inside. */
import { describe, expect, test } from 'bun:test';

import { pageHeight } from '../../../packages/ui/jsx/lib/frameMeasure';
import { range } from '../../range';

const { clampHeight, follow, frameScale, frameStyles, HOLD_TIME, NOT_FOLLOWING, release } =
  await import('../../../packages/ui/jsx/lib/frameSize');

const sizing = {
  height: undefined,
  ratio: undefined,
  fit: false,
  measured: undefined,
  minHeight: undefined,
  maxHeight: undefined,
  pageWidth: undefined,
  boxWidth: undefined,
};

describe('the size of a frame', () => {
  test('without anything it is as tall as a browser makes an iframe', () => {
    expect(frameStyles(sizing)).toEqual({ box: { height: '150px' }, frame: {} });
  });
  test('a height is pixels or any length; a ratio stands in for it', () => {
    expect(frameStyles({ ...sizing, height: 300 }).box).toEqual({ height: '300px' });
    expect(frameStyles({ ...sizing, height: '50vh' }).box).toEqual({ height: '50vh' });
    expect(frameStyles({ ...sizing, ratio: 16 / 9, height: 300 }).box).toEqual({
      aspectRatio: String(16 / 9),
    });
  });
  test('a frame that fits keeps its first height until the page has said its own, then stays in its limits', () => {
    const fit = { ...sizing, fit: true, height: 200, ratio: 2 };
    expect(frameStyles(fit).box).toEqual({ height: '200px' });
    expect(frameStyles({ ...fit, measured: 480 }).box).toEqual({ height: '480px' });
    expect(frameStyles({ ...fit, measured: 480, maxHeight: 400 }).box).toEqual({ height: '400px' });
    expect(frameStyles({ ...fit, measured: 80, minHeight: 120 }).box).toEqual({ height: '120px' });
    expect(clampHeight(50, 100, 80)).toBe(80);
  });
  test('a page that is wider than the frame is shown smaller, never larger', () => {
    expect(frameScale(1000, 500)).toBe(0.5);
    expect(frameScale(1000, 2000)).toBe(1);
    expect([frameScale(undefined, 500), frameScale(1000, undefined), frameScale(0, 5)]).toEqual([
      1, 1, 1,
    ]);
    expect(frameScale(1000, 0)).toBe(1);
    const small = frameStyles({ ...sizing, height: 300, pageWidth: 1000, boxWidth: 500 });
    expect(small).toEqual({
      box: { height: '300px' },
      frame: { width: '200%', height: '200%', transform: 'scale(0.5)' },
    });
    expect(frameStyles({ ...sizing, pageWidth: 1000, boxWidth: 1200 }).frame).toEqual({});
  });
  test('shown smaller, a frame that fits is as tall as the page looks', () => {
    const styles = frameStyles({
      ...sizing,
      fit: true,
      measured: 800,
      pageWidth: 1000,
      boxWidth: 250,
    });
    expect(styles.box).toEqual({ height: '200px' });
    expect(styles.frame['transform']).toBe('scale(0.25)');
  });
});

/** A page as far as its height is asked: the window, the root, and the body with its margin below. */
function pageLike(sizes: {
  window: number | undefined;
  scrolls: number;
  root: number;
  body?: number;
  margin?: string;
}): Document {
  const { window: innerHeight, scrolls, root, body, margin = '0px' } = sizes;
  return {
    documentElement: {
      scrollHeight: scrolls,
      getBoundingClientRect: () => ({ height: root, top: -10 }),
    },
    body: body === undefined ? null : { getBoundingClientRect: () => ({ bottom: body - 10 }) },
    defaultView:
      innerHeight === undefined
        ? null
        : { innerHeight, getComputedStyle: () => ({ marginBottom: margin }) },
  } as unknown as Document;
}

describe('the height a page needs', () => {
  test('a page taller than its window is as tall as it scrolls', () => {
    expect(pageHeight(pageLike({ window: 150, scrolls: 480, root: 150, body: 150 }))).toBe(480);
  });
  test('a pixel more than the window is rounding, not scrolling', () => {
    expect(pageHeight(pageLike({ window: 244, scrolls: 245, root: 87, body: 87 }))).toBe(87);
  });
  test('a page that fits is as tall as its root', () => {
    expect(pageHeight(pageLike({ window: 400, scrolls: 400, root: 300, body: 300 }))).toBe(300);
  });
  test('where the root is stretched to the window, it is the body with its margin', () => {
    expect(
      pageHeight(pageLike({ window: 400, scrolls: 400, root: 400, body: 180, margin: '8px' })),
    ).toBe(188);
    expect(
      pageHeight(pageLike({ window: 400, scrolls: 400, root: 400, body: 180, margin: 'auto' })),
    ).toBe(180);
  });
  test('a page that stretches its body too never asks for less than it has', () => {
    expect(pageHeight(pageLike({ window: 400, scrolls: 400, root: 400, body: 400 }))).toBe(400);
  });
  test('a page without a body or a window is its root', () => {
    expect(pageHeight(pageLike({ window: 400, scrolls: 400, root: 120 }))).toBe(120);
    const alone = pageLike({ window: undefined, scrolls: 900, root: 120, body: 50 });
    expect(pageHeight(alone)).toBe(120);
  });
});

describe('following the height of the page inside', () => {
  /** Five growths in a row, 30 ms apart, from 300: the fifth is held back. */
  const held = (): ReturnType<typeof follow> => {
    let state = follow(NOT_FOLLOWING, 300, 0);
    range(1, 6).forEach((step) => {
      state = follow(state, 300 + step * 20, step * 30);
    });
    return state;
  };
  test('takes each new height, and keeps the state for the same one', () => {
    const first = follow(NOT_FOLLOWING, 300, 1000);
    expect([first.height, first.held]).toEqual([300, undefined]);
    expect(follow(first, 300, 5000)).toBe(first);
    expect(follow(first, 120, 5000).height).toBe(120);
  });
  test('after a few growths in a row the frame stands still once', () => {
    let state = follow(NOT_FOLLOWING, 300, 0);
    range(1, 5).forEach((step) => {
      state = follow(state, 300 + step * 20, step * 30);
    });
    expect([state.height, state.held]).toEqual([380, undefined]);
    state = follow(state, 400, 150);
    expect([state.height, state.held]).toEqual([380, 400]);
    expect(follow(state, 400, 10_000)).toBe(state);
  });
  test('a page that goes on growing while the frame stands still grows by itself, and is followed again', () => {
    let state = follow(held(), 420, 180);
    expect([state.height, state.held, state.steps]).toEqual([420, undefined, 0]);
    // Text that streams in: fifty lines, each a moment after the last
    range(1, 51).forEach((step) => {
      state = follow(state, 420 + step * 20, 180 + step * 16);
      // Where it ends on a height that was held back, the frame takes it a moment later
      if (step === 50) state = release(state, 180 + step * 16 + HOLD_TIME);
    });
    expect([state.height, state.isLoop]).toEqual([1420, false]);
  });
  test('a page that answers the held height with more growth at once grows with the frame: the frame goes back to where the row began and stays', () => {
    const letGo = release(held(), 700);
    expect([letGo.height, letGo.held, letGo.isTrying]).toEqual([400, undefined, true]);
    const loop = follow(letGo, 420, 730);
    expect([loop.height, loop.isLoop]).toEqual([300, true]);
    // Going back makes such a page ask again, for less than the last time but more than the frame has
    expect(follow(loop, 320, 760)).toBe(loop);
    expect(follow(loop, 300, 9000)).toBe(loop);
  });
  test('a frame that stays may still shrink with the page, and then follows it again', () => {
    const loop = follow(release(held(), 700), 420, 730);
    const lower = follow(loop, 200, 5000);
    expect([lower.height, lower.isLoop]).toEqual([200, false]);
    expect(follow(lower, 260, 9000).height).toBe(260);
  });
  test('a page that says nothing after the held height was taken was only growing: later growth is followed', () => {
    const letGo = release(held(), 700);
    const later = follow(letGo, 460, 700 + HOLD_TIME + 1);
    expect([later.height, later.isLoop, later.isTrying]).toEqual([460, false, false]);
  });
  test('nothing is released where nothing is held', () => {
    const state = follow(NOT_FOLLOWING, 300, 0);
    expect(release(state, 100)).toBe(state);
  });
  test('growing slowly, or shrinking in between, is never held', () => {
    let slow = follow(NOT_FOLLOWING, 300, 0);
    range(1, 21).forEach((step) => {
      slow = follow(slow, 300 + step, step * 1000);
    });
    expect([slow.height, slow.held]).toEqual([320, undefined]);
    let mixed = follow(NOT_FOLLOWING, 300, 0);
    [320, 340, 330, 350, 370, 390, 410].forEach((height, index) => {
      mixed = follow(mixed, height, (index + 1) * 10);
    });
    expect([mixed.height, mixed.held]).toEqual([410, undefined]);
  });
});
