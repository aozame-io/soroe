/** A toolbar menu is drawn anew on every change: this keeps it open while several things are picked in it. */

const controlsOf = (menu: Element): HTMLElement[] => [
  ...menu.querySelectorAll<HTMLElement>('summary, input, select'),
];

/** Call once per menu, and the result with each new drawing: it takes over the open state and the focus. */
export function createStayOpen(): (menu: HTMLElement) => void {
  let shown: HTMLDetailsElement | undefined;
  // The canvas takes the clicks there, so the menu does not see them.
  globalThis.addEventListener('blur', () => {
    if (shown !== undefined) shown.open = false;
  });
  return (menu) => {
    if (!(menu instanceof HTMLDetailsElement)) return;
    const before = shown;
    shown = menu;
    if (before?.open !== true) return;
    menu.open = true;
    const { activeElement } = document;
    const focused =
      activeElement instanceof HTMLElement ? controlsOf(before).indexOf(activeElement) : -1;
    if (focused !== -1) queueMicrotask(() => controlsOf(menu)[focused]?.focus());
  };
}
