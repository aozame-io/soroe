import { useEffect, useState } from '#jsx';

export type SheetSeen = { top: number; start: number; width: number; height: number };
/** Until the size is known, as on a server. */
const AT_FIRST: SheetSeen = { top: 0, start: 0, width: 960, height: 480 };
/** What is seen changes in steps of so many pixels, so that not every bit of a scroll draws again. */
export const SEEN_STEP = 64;

const inSteps = (place: number): number => Math.max(0, place - (place % SEEN_STEP));
const isSame = (a: SheetSeen, b: SheetSeen): boolean =>
  a.top === b.top && a.start === b.start && a.width === b.width && a.height === b.height;

/** The part of a scrolled box that is in sight. */
export function useSheetSeen(boxRef: { current: HTMLElement | null }): SheetSeen {
  const [seen, setSeen] = useState(AT_FIRST);
  useEffect(() => {
    const box = boxRef.current;
    if (box === null) return undefined;
    const look = (): void => {
      const { clientWidth: width, clientHeight: height } = box;
      const size =
        width === 0 ? { width: AT_FIRST.width, height: AT_FIRST.height } : { width, height };
      // From right to left the browser counts below zero
      const next = {
        top: inSteps(box.scrollTop),
        start: inSteps(Math.abs(box.scrollLeft)),
        ...size,
      };
      setSeen((before) => (isSame(before, next) ? before : next));
    };
    look();
    box.addEventListener('scroll', look, { passive: true });
    const sizes = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(look);
    sizes?.observe(box);
    return () => {
      box.removeEventListener('scroll', look);
      sizes?.disconnect();
    };
  }, [boxRef]);
  return seen;
}
