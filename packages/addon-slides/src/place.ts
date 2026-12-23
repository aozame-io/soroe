/** Which slide a deck was left on: kept for the tab, and in the address when the deck is opened alone. */

/** Where the deck was left, so that saving the file (which draws the page again) stays on the slide. */
const keyOf = (pageId: string): string => `soroe-slides:${pageId}`;

export function remembered(pageId: string): number {
  const fromHash = /^#(?<n>\d+)$/u.exec(location.hash)?.groups?.['n'];
  try {
    const stored = fromHash ?? sessionStorage.getItem(keyOf(pageId));
    return stored === null ? 0 : Number(stored) - 1;
  } catch {
    return 0; // storage is closed to this page
  }
}

export function remember(pageId: string, slide: number): void {
  try {
    sessionStorage.setItem(keyOf(pageId), String(slide + 1));
  } catch {
    // storage is closed to this page: the deck opens on its first slide next time
  }
  // On its own (not inside the catalog) the address says the slide, so that a link leads to it
  if (globalThis.parent === globalThis.window)
    history.replaceState(history.state, '', `#${String(slide + 1)}`);
}
