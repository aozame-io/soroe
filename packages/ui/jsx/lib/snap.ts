/** A row that scrolls sideways and stops at each of its children (CSS scroll snap): which one shows, and going to another. */
import { useEffect, useRef, useState } from '#jsx';

/** The child whose start is nearest to the start of the row, from where each starts. */
export function nearestOf(starts: readonly number[]): number {
  let nearest = 0;
  starts.forEach((start, i) => {
    if (Math.abs(start) < Math.abs(starts[nearest] ?? Infinity)) nearest = i;
  });
  return nearest;
}

/** A place in the row, kept inside it. With `wraps`, one past the end is the start. */
export function placeIn(to: number, count: number, wraps = false): number {
  if (count <= 0) return 0;
  if (wraps) return ((to % count) + count) % count;
  return Math.min(Math.max(to, 0), count - 1);
}

/** How far each child starts from the start of the row, along the way the text runs. */
function startsOf(track: HTMLElement): number[] {
  const isRtl = getComputedStyle(track).direction === 'rtl';
  const row = track.getBoundingClientRect();
  return [...track.children].map((child) => {
    const box = child.getBoundingClientRect();
    return isRtl ? box.right - row.right : box.left - row.left;
  });
}

/** With no scroll event for this long, the row has come to rest. */
const SETTLED = 120;

/** Scrolls the row to a child, and says whether there was any way to go. */
function scrollTo(track: HTMLElement, to: number, how?: 'at once'): boolean {
  const left = startsOf(track)[to];
  if (left === undefined || Math.abs(left) < 1) return false;
  // By the row alone: `scrollIntoView` would also move the page
  if (how === undefined) track.scrollBy({ left });
  else {
    // Without the stops for a moment: a jump would halt at each child on the way
    track.style.scrollSnapType = 'none';
    track.scrollBy({ left, behavior: 'instant' });
    track.style.scrollSnapType = '';
  }
  return true;
}

export type Snap = {
  trackRef: { current: HTMLDivElement | null };
  /** The child that shows, or the first of those that show. */
  index: number;
  /** Scrolls to a child. `at once` skips the movement: for a row that was just opened. */
  go: (to: number, how?: 'at once') => void;
  /** One on or back from where it is going, so that two presses in a row are two steps. */
  step: (by: number) => void;
};

/** Follows the scrolling of the row, so that a finger, the wheel, the keys and the buttons all agree. */
export function useSnap(count: number, onIndexChange?: (index: number) => void): Snap {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const toldRef = useRef(0);
  /** Where the last `go` is still on its way to. */
  const wantRef = useRef<number | undefined>(undefined);
  const howRef = useRef<'at once' | undefined>(undefined);
  const tellRef = useRef(onIndexChange);
  useEffect(() => {
    tellRef.current = onIndexChange;
  });
  useEffect(() => {
    const track = trackRef.current;
    if (track === null) return undefined;
    let frame = 0;
    let rest: ReturnType<typeof setTimeout> | undefined;
    let stoppedAt: number | undefined;
    const read = (): number => {
      frame = 0;
      const now = nearestOf(startsOf(track));
      setIndex(now);
      if (now === wantRef.current) wantRef.current = undefined;
      if (now !== toldRef.current) tellRef.current?.(now);
      toldRef.current = now;
      return now;
    };
    /** The row has come to rest. A stop on the way is not the end: go on from there, unless nothing moved. */
    const settle = (): void => {
      const now = read();
      const want = wantRef.current;
      if (want === undefined || stoppedAt === now) wantRef.current = undefined;
      else scrollTo(track, want, howRef.current);
      stoppedAt = wantRef.current === undefined ? undefined : now;
    };
    const onScroll = (): void => {
      if (frame === 0)
        frame = requestAnimationFrame(() => {
          read();
        });
      clearTimeout(rest);
      rest = setTimeout(settle, SETTLED);
    };
    // A finger or the wheel takes over from a button
    const forget = (): void => {
      wantRef.current = undefined;
    };
    track.addEventListener('scroll', onScroll, { passive: true });
    track.addEventListener('pointerdown', forget, { passive: true });
    track.addEventListener('wheel', forget, { passive: true });
    return () => {
      track.removeEventListener('scroll', onScroll);
      track.removeEventListener('pointerdown', forget);
      track.removeEventListener('wheel', forget);
      cancelAnimationFrame(frame);
      clearTimeout(rest);
    };
  }, []);
  const go = (to: number, how?: 'at once'): void => {
    const track = trackRef.current;
    if (track === null || count === 0) return;
    const moved = scrollTo(track, placeIn(to, count), how);
    wantRef.current = moved ? placeIn(to, count) : undefined;
    howRef.current = how;
  };
  const shown = placeIn(index, count);
  const step = (by: number): void => go((wantRef.current ?? shown) + by);
  return { trackRef, index: shown, go, step };
}
