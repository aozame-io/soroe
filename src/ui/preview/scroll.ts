/** The preview's half of scrolling two canvases together (../scroll.ts). */
import { readScroll, sendScroll, type ScrollPosition } from '../common/scroll';

/** Where the page ends up when asked for `p`: a shorter page stops earlier. */
function reachable(p: ScrollPosition): ScrollPosition {
  const { scrollWidth, scrollHeight, clientWidth, clientHeight } = document.documentElement;
  return {
    x: Math.min(p.x, Math.max(0, scrollWidth - clientWidth)),
    y: Math.min(p.y, Math.max(0, scrollHeight - clientHeight)),
  };
}

/** Follows the positions `manager` sends, and reports the user's own scrolling, until it says stop. */
export function shareScroll(manager: Window): void {
  let wanted: ScrollPosition = { x: 0, y: 0 };
  let sharing: AbortController | undefined;

  const follow = (): void => {
    globalThis.scrollTo({ left: wanted.x, top: wanted.y, behavior: 'instant' });
  };
  const report = (): void => {
    const { x, y } = reachable(wanted);
    // Our own scrolling, or as close as this page gets: reporting it would pull the longer page back
    if (Math.abs(globalThis.scrollX - x) <= 1 && Math.abs(globalThis.scrollY - y) <= 1) return;
    wanted = { x: globalThis.scrollX, y: globalThis.scrollY };
    sendScroll(manager, wanted);
  };
  const start = (): void => {
    sharing = new AbortController();
    globalThis.addEventListener('scroll', report, { passive: true, signal: sharing.signal });
    // The story may render, and make the page long enough, after the position came
    const observer = new ResizeObserver(follow);
    const root = document.querySelector('#storybook-root');
    [document.body, root].forEach((el) => {
      if (el !== null) observer.observe(el);
    });
    sharing.signal.addEventListener('abort', () => observer.disconnect());
  };

  globalThis.addEventListener('message', (ev) => {
    if (ev.source !== manager) return;
    const position = readScroll(ev.data);
    if (position === undefined) return;
    if (position === null) {
      sharing?.abort();
      sharing = undefined;
      return;
    }
    wanted = position;
    if (sharing === undefined) start();
    follow();
  });
}
