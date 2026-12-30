/** A toolbar menu is drawn anew on every change: this keeps it open while several things are picked in it. */

const controlsOf = (menu: Element): HTMLElement[] => [
  ...menu.querySelectorAll<HTMLElement>('summary, input, select'),
];

/** For a box drawn in the place of one that was open: it is there at once, and does not fade in again. */
export const drawnAgain = (box: HTMLElement): void => {
  box.style.transition = 'none';
};

/** Call once per menu, and the result with each new drawing: it takes over the open state and the focus. */
export function createStayOpen(): (menu: HTMLElement) => void {
  let shown: HTMLDetailsElement | undefined;
  return (menu) => {
    if (!(menu instanceof HTMLDetailsElement)) return;
    const before = shown;
    shown = menu;
    if (before?.open !== true) return;
    const box = menu.querySelector<HTMLElement>(':scope > :not(summary)');
    if (box !== null) {
      drawnAgain(box);
      menu.addEventListener('toggle', () => {
        if (!menu.open) box.style.transition = '';
      });
    }
    menu.open = true;
    const { activeElement } = document;
    const focused =
      activeElement instanceof HTMLElement ? controlsOf(before).indexOf(activeElement) : -1;
    if (focused !== -1) queueMicrotask(() => controlsOf(menu)[focused]?.focus());
  };
}
