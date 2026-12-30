/**
 * The two versions of a comparison scroll together, however the reader scrolls them.
 *
 *   scroll "after" to 800, both pages 2000 long   → both at 800
 *   scroll "after" to 800, "before" only 500 long → "after" at 800, "before" at 500
 *   then scroll "before" to 400                   → both at 400
 *   "after" gets 100 long for a moment, then 2000 → both at 400 again
 *
 * The expected answer needs no bookkeeping: each page is where the reader last scrolled to, or at
 * its own end when it is shorter. The code has to tell the reader's scrolling from the scrolling it
 * did itself and from a page that got shorter, which all reach it as the same event; a mistake there
 * pulls the longer page back, or sends the two back and forth for ever.
 *
 * Not covered: a reader who scrolls a page to its end while its content is still growing towards
 * the place they scrolled to before (it looks the same as a page that got shorter); pages of another origin, which are scrolled by messages (src/ui/common/scroll.ts), and
 * the frame of the screen in which each page is drawn, which only a browser shows.
 */
import { expect } from 'bun:test';

import { array, constantFrom, integer, record, tuple, type Arbitrary } from 'fast-check';

import { scrollTogether } from '../../../src/ui/manager/review/compareScroll';
import { scrollPage as page } from '../../support/scrollPage';
import { oracle } from '../oracle';

type Step =
  /** The reader scrolls page `on` to `y`. */
  | { kind: 'scroll'; on: 0 | 1; y: number }
  /** The story on page `on` renders something else: the page is now `end` long past its window. */
  | { kind: 'resize'; on: 0 | 1; end: number };
type Run = { ends: [number, number]; steps: Step[] };

const side = constantFrom<0 | 1>(0, 1);
const length = integer({ min: 0, max: 30 }).map((n) => n * 100);
const step: Arbitrary<Step> = record({
  kind: constantFrom('scroll' as const),
  on: side,
  y: length,
});
const resize: Arbitrary<Step> = record({
  kind: constantFrom('resize' as const),
  on: side,
  end: length,
});
const steps = array(
  constantFrom(step, step, step, resize).chain((s) => s),
  { maxLength: 12 },
);

oracle<Run>({
  law: 'for every way of scrolling two pages that are compared, both end where the reader last scrolled, or at their own end',
  authority:
    'docs/sharing/compare.md: "The other version gets the same args, globals […], viewport and zoom, and the two scroll together."',
  inputs: record({ ends: tuple(length, length), steps }),
  edges: [
    { ends: [2000, 2000], steps: [{ kind: 'scroll', on: 0, y: 800 }] },
    // the shorter page stops at its end, and does not pull the longer one back
    { ends: [2000, 500], steps: [{ kind: 'scroll', on: 0, y: 800 }] },
    // … and leads when the reader scrolls it, also back to where it was put
    {
      ends: [2000, 500],
      steps: [
        { kind: 'scroll', on: 0, y: 800 },
        { kind: 'scroll', on: 1, y: 400 },
        { kind: 'scroll', on: 1, y: 500 },
      ],
    },
    // a single pixel is scrolling too
    {
      ends: [2000, 2000],
      steps: [
        { kind: 'scroll', on: 0, y: 800 },
        { kind: 'scroll', on: 0, y: 801 },
        { kind: 'scroll', on: 1, y: 800 },
      ],
    },
    // a page that is short for a moment (the story renders again) comes back
    {
      ends: [2000, 2000],
      steps: [
        { kind: 'scroll', on: 0, y: 800 },
        { kind: 'resize', on: 0, end: 100 },
        { kind: 'resize', on: 0, end: 2000 },
      ],
    },
    // the story renders after the position came
    {
      ends: [2000, 0],
      steps: [
        { kind: 'scroll', on: 0, y: 800 },
        { kind: 'resize', on: 1, end: 2000 },
      ],
    },
  ],
  check: async ({ ends, steps: all }) => {
    const pages = [page(ends[0]), page(ends[1])] as const;
    const together = scrollTogether(() => pages.map((p) => p.win));
    pages.forEach((p) => {
      together.watch(p.win);
    });
    together.to({ x: 0, y: 0 });
    const settle = (): void => {
      let rounds = 0;
      // oxlint-disable-next-line no-restricted-syntax -- each page can move the other: goes on until both stand still
      while (pages.map((p) => p.drain()).some(Boolean)) {
        rounds += 1;
        if (rounds > 10) throw new Error('the two pages keep scrolling each other');
      }
    };
    settle();
    /** Where the reader left the page they scrolled last. */
    let wanted = 0;
    all.forEach((s) => {
      const p = pages[s.on];
      if (s.kind === 'resize') p.resize(s.end);
      else if (Math.min(Math.max(0, s.y), p.state.end) !== p.state.y) {
        p.moveTo(s.y);
        wanted = p.state.y;
      }
      settle();
      const asked = wanted;
      expect(pages.map((q) => q.state.y)).toEqual(pages.map((q) => Math.min(asked, q.state.end)));
    });
    together.stop();
    await Promise.resolve();
  },
});
