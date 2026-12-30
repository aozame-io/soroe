/**
 * Scrolls the sidebar to the selected row.
 *
 * On the first page the rows are drawn before everything that sizes them is there (fonts, the
 * buttons of a row). When that comes, every row gets a little taller, and in a long sidebar the
 * selected row, far down, moves out of view again. So until the reader touches the sidebar (or a
 * few seconds pass), the row is brought back each time the tree changes its height.
 *
 * Rows get their real height only when they come into view (`content-visibility`), so scrolling
 * changes the height of the tree, too. The scrollbar sends no pointer events in Safari: the place
 * itself tells that the reader has scrolled.
 */
import row from './tree.module.css';

const SETTLE_MS = 5000;

function scrollToSelected(sidebarBody: HTMLElement): void {
  sidebarBody.querySelector(`.${row['is-selected']}`)?.scrollIntoView({ block: 'nearest' });
}

/** Where a sidebar was before a search, or the entries opened last, took the place of the whole tree. */
type Place = { top: number; hasChosen: boolean };
const places = new WeakMap<HTMLElement, Place>();

/**
 * Draws the sidebar. What takes the tree's place starts at its top. After it, the tree is where it
 * was, or at the entry that was chosen meanwhile.
 */
export function keepPlace(sidebarBody: HTMLElement, isWhole: boolean, draw: () => void): void {
  const place = places.get(sidebarBody);
  if (!isWhole && place === undefined) {
    places.set(sidebarBody, { top: sidebarBody.scrollTop, hasChosen: false });
    draw();
    sidebarBody.scrollTop = 0;
    return;
  }
  draw();
  if (!isWhole || place === undefined) return;
  places.delete(sidebarBody);
  sidebarBody.scrollTop = place.top;
  if (place.hasChosen) scrollToSelected(sidebarBody);
}

export function revealSelected(sidebarBody: HTMLElement, firstPage: boolean): void {
  const place = places.get(sidebarBody);
  if (place !== undefined) place.hasChosen = true;
  if (!firstPage) {
    requestAnimationFrame(() => {
      scrollToSelected(sidebarBody);
    });
    return;
  }
  /** Where this left the sidebar. Its own scrolling is told later, at this same place. */
  let left = sidebarBody.scrollTop;
  const reveal = (): void => {
    scrollToSelected(sidebarBody);
    left = sidebarBody.scrollTop;
  };
  const stop = new AbortController();
  const signal = AbortSignal.any([stop.signal, AbortSignal.timeout(SETTLE_MS)]);
  const resized = new ResizeObserver(reveal);
  signal.addEventListener('abort', () => {
    resized.disconnect();
  });
  requestAnimationFrame(() => {
    // The reader was faster
    if (signal.aborted) return;
    reveal();
    [...sidebarBody.children].forEach((child) => {
      resized.observe(child);
    });
  });
  ['wheel', 'pointerdown', 'keydown', 'touchstart'].forEach((type) => {
    sidebarBody.addEventListener(
      type,
      () => {
        stop.abort();
      },
      { signal, passive: true },
    );
  });
  sidebarBody.addEventListener(
    'scroll',
    () => {
      if (Math.abs(sidebarBody.scrollTop - left) > 1) stop.abort();
    },
    { signal, passive: true },
  );
}
