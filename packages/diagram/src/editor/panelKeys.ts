/** The keys with Ctrl (⌘) work from the panels around the drawing too: after a click on a button the focus is there. */

/** What takes keys itself: a field, or a list to choose from. */
const TAKES = 'input:not([type="checkbox"], [type="radio"]), textarea, select, [contenteditable]';

/** Whether the focus is on something of the editor around the drawing that leaves such keys to it. */
export const isBeside = (
  host: HTMLElement,
  whole: Element | null,
  target: EventTarget | null,
): boolean =>
  target instanceof Element &&
  !host.contains(target) &&
  whole?.contains(target) === true &&
  target.closest(TAKES) === null;
