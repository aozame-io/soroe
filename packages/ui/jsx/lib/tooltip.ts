import { holdBeside } from './popup';

/** So that a pointer that only passes does not open it, and one on its way to it does not close it. */
const OPEN_AFTER = 400;
const CLOSE_AFTER = 150;

type Where = Parameters<typeof holdBeside>[2];
const ABOVE: Where = { side: 'above', align: 'center' };

/**
 * Shows the last element in `anchor` (the tooltip, or a card) beside the control before it, as WCAG
 * 1.4.13 asks: it can be pointed at, Escape takes it away, and it stays as long as the pointer or the
 * focus does.
 */
export function holdTooltip(anchor: HTMLElement, where: Where = ABOVE): () => void {
  const tip = anchor.querySelector<HTMLElement>(
    ':scope > [role="tooltip"], :scope > [popover]:last-child',
  );
  if (tip === null) return () => undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let letGo: (() => void) | undefined;
  const hide = (): void => {
    clearTimeout(timer);
    letGo?.();
    letGo = undefined;
  };
  const onKey = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape') return;
    // Only the tooltip, not also the dialog it is in
    e.preventDefault();
    e.stopPropagation();
    hide();
  };
  const show = (): void => {
    clearTimeout(timer);
    const control = anchor.firstElementChild;
    if (letGo !== undefined || control === null) return;
    tip.showPopover();
    const stopPlacing = holdBeside(tip, control, where);
    document.addEventListener('keydown', onKey, true);
    letGo = () => {
      stopPlacing();
      document.removeEventListener('keydown', onKey, true);
      if (tip.isConnected) tip.hidePopover();
    };
  };
  const later = (run: () => void, ms: number) => (): void => {
    clearTimeout(timer);
    timer = setTimeout(run, ms);
  };
  const listeners = {
    pointerenter: later(show, OPEN_AFTER),
    pointerleave: later(hide, CLOSE_AFTER),
    // Not for a click, which gives the focus too
    focusin: () => {
      if (anchor.querySelector(':focus-visible') !== null) show();
    },
    focusout: hide,
    click: hide,
  };
  Object.entries(listeners).forEach(([type, run]) => {
    anchor.addEventListener(type, run);
  });
  return () => {
    Object.entries(listeners).forEach(([type, run]) => {
      anchor.removeEventListener(type, run);
    });
    hide();
  };
}
