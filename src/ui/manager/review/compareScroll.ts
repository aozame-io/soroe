/**
 * Scrolling the frames of a comparison together when all are on this origin: a scroll is copied to
 * the others inside its own event, before the browser draws, so that they move in the same frame of
 * the screen. Passed on as messages (../../scroll.ts, for a catalog on another origin), the others
 * are drawn two frames later.
 */
import type { ScrollPosition } from '../../common/scroll';

type Frames = () => (Window | null | undefined)[];

export type ScrollTogether = {
  /** Starts with a frame, or starts again after it loaded another page. */
  watch: (win: Window) => void;
  to: (position: ScrollPosition) => void;
  stop: () => void;
};

/** The page in `win` with its own classes. A page of another origin (the address led elsewhere) cannot be watched. */
function pageOf(win: Window): (Window & typeof globalThis) | undefined {
  try {
    return win.document.defaultView ?? undefined;
  } catch {
    return undefined;
  }
}

/** On one axis: the page is where it was last seen, or at its end, short of what was asked. */
const itself = (now: number, before: number | undefined, asked: number, end: number): boolean =>
  now === before || (asked > end && Math.abs(now - end) <= 1);

export function scrollTogether(frames: Frames): ScrollTogether {
  let wanted: ScrollPosition | undefined;
  const watching = new Map<Window, AbortController>();
  /** Where each frame was last seen: where it was put (a shorter page stops earlier), or where the reader left it. */
  const seen = new Map<Window, ScrollPosition>();

  const put = (win: Window, { x, y }: ScrollPosition): void => {
    const page = pageOf(win);
    if (page === undefined) return;
    page.scrollTo({ left: x, top: y, behavior: 'instant' });
    seen.set(win, { x: page.scrollX, y: page.scrollY });
  };

  /**
   * Whether the page moved by itself: it is where it was put, or its content got shorter and it is
   * at its end, short of where the reader scrolled to. Passing that on would pull the longer page back.
   */
  const movedItself = (win: Window, page: Window, at: ScrollPosition): boolean => {
    const { scrollWidth, scrollHeight, clientWidth, clientHeight } = page.document.documentElement;
    const known = seen.get(win);
    return (
      wanted !== undefined &&
      itself(at.x, known?.x, wanted.x, scrollWidth - clientWidth) &&
      itself(at.y, known?.y, wanted.y, scrollHeight - clientHeight)
    );
  };

  const onScroll = (win: Window): void => {
    const page = pageOf(win);
    if (wanted === undefined || page === undefined) return;
    const at = { x: page.scrollX, y: page.scrollY };
    if (movedItself(win, page, at)) return;
    seen.set(win, at);
    wanted = at;
    frames().forEach((other) => {
      if (other && other !== win) put(other, at);
    });
  };

  return {
    watch(win) {
      watching.get(win)?.abort();
      const page = pageOf(win);
      if (page === undefined) return;
      const stop = new AbortController();
      watching.set(win, stop);
      win.addEventListener(
        'scroll',
        () => {
          onScroll(win);
        },
        { passive: true, signal: stop.signal },
      );
      // The story may render, and make the page long enough, after the position came
      const observer = new page.ResizeObserver(() => {
        if (wanted !== undefined) put(win, wanted);
      });
      const root = win.document.querySelector('#storybook-root');
      [win.document.body, root].forEach((el) => {
        if (el !== null) observer.observe(el);
      });
      stop.signal.addEventListener('abort', () => {
        observer.disconnect();
      });
      if (wanted !== undefined) put(win, wanted);
    },
    to(position) {
      wanted = position;
      frames().forEach((win) => {
        if (win) put(win, position);
      });
    },
    stop() {
      watching.forEach((stop) => {
        stop.abort();
      });
      watching.clear();
      seen.clear();
      wanted = undefined;
    },
  };
}
