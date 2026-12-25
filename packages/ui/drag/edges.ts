/** Scrolls what is under a dragged item when the pointer comes near its edge. */
import type { Box, Point } from './boxes';

/** How near the edge it starts, in px, and how fast it is right at the edge, in px per second. */
const NEAR = 56;
const FAST = 1100;

/** From -1 (at the start) to 1 (at the end): 0 away from both edges. */
function pull(at: number, start: number, end: number): number {
  const near = Math.min(NEAR, (end - start) / 4);
  if (at < start + near) return -Math.min(1, (start + near - at) / near);
  if (at > end - near) return Math.min(1, (at - end + near) / near);
  return 0;
}

const windowBox = (): Box => ({ left: 0, top: 0, right: innerWidth, bottom: innerHeight });
const canScroll = (value: string): boolean => value === 'auto' || value === 'scroll';

/** The boxes that scroll around an element, from the inside out, and the page. */
function* scrollersOf(el: Element | null): Generator<[Element, Box]> {
  const page = document.scrollingElement;
  // oxlint-disable-next-line no-restricted-syntax -- a generator: `yield` cannot be in a callback, and who asks may stop at the first box
  for (
    let box = el;
    box !== null && box !== page && box !== document.body;
    box = box.parentElement
  ) {
    const { overflowX, overflowY } = getComputedStyle(box);
    if (canScroll(overflowX) || canScroll(overflowY)) yield [box, box.getBoundingClientRect()];
  }
  if (page !== null) yield [page, windowBox()];
}

/** Scrolls by a part of a second, the innermost box that can. Returns whether something moved. */
function scrollOnce(under: Element | null, { x, y }: Point, seconds: number): boolean {
  let [isDoneX, isDoneY] = [false, false];
  // oxlint-disable-next-line no-restricted-syntax -- each box is measured only after the one inside it has scrolled
  for (const [el, box] of scrollersOf(under)) {
    const [left, top] = [el.scrollLeft, el.scrollTop];
    const by = (part: number): number => Math.sign(part) * Math.ceil(part ** 2 * FAST * seconds);
    const dx = isDoneX ? 0 : by(pull(x, box.left, box.right));
    const dy = isDoneY ? 0 : by(pull(y, box.top, box.bottom));
    if (dx !== 0 || dy !== 0) el.scrollBy({ left: dx, top: dy, behavior: 'instant' });
    isDoneX ||= el.scrollLeft !== left;
    isDoneY ||= el.scrollTop !== top;
  }
  return isDoneX || isDoneY;
}

export type EdgeScroll = {
  /** The pointer is here now, over this element. */
  at: (point: Point, under: Element | null) => void;
  stop: () => void;
};

/** `moved` is called after each scroll: the same pointer is over something else then. */
export function edgeScroll(moved: () => void): EdgeScroll {
  let frame: number | undefined;
  let last: { point: Point; under: Element | null } | undefined;
  const step = (since: number): void => {
    frame = requestAnimationFrame((now) => {
      frame = undefined;
      if (last === undefined) return;
      // Not a jump after a frame that took long
      const seconds = Math.min(now - since, 50) / 1000;
      if (!scrollOnce(last.under, last.point, seconds)) return;
      // First, so that what `moved` tells does not start a second one
      step(now);
      moved();
    });
  };
  return {
    at: (point, under) => {
      last = { point, under };
      if (frame === undefined) step(performance.now() - 16);
    },
    stop: () => {
      last = undefined;
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = undefined;
    },
  };
}
