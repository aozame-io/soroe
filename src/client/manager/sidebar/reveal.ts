/**
 * Scrolls the sidebar to the selected row.
 *
 * On the first page the rows are drawn before everything that sizes them is there (fonts, the
 * buttons of a row). When that comes, every row gets a little taller, and in a long sidebar the
 * selected row, far down, moves out of view again. So until the reader touches the sidebar (or a
 * few seconds pass), the row is brought back each time the tree changes its height.
 */
import row from './tree.module.css';

const SETTLE_MS = 5000;

export function revealSelected(sidebarBody: HTMLElement, firstPage: boolean): void {
  const reveal = (): void =>
    sidebarBody.querySelector(`.${row['is-selected']}`)?.scrollIntoView({ block: 'nearest' });
  if (!firstPage) {
    requestAnimationFrame(reveal);
    return;
  }
  const stop = new AbortController();
  const { signal } = stop;
  const resized = new ResizeObserver(reveal);
  signal.addEventListener('abort', () => {
    resized.disconnect();
  });
  requestAnimationFrame(() => {
    reveal();
    for (const child of sidebarBody.children) resized.observe(child);
  });
  for (const type of ['wheel', 'pointerdown', 'keydown', 'touchstart'])
    sidebarBody.addEventListener(
      type,
      () => {
        stop.abort();
      },
      { signal, passive: true },
    );
  setTimeout(() => {
    stop.abort();
  }, SETTLE_MS);
}
