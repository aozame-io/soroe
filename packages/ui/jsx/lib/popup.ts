/** Puts a popup beside what it belongs to, where there is room, and keeps it there. */

/** `popover`, which the types of the frameworks do not agree on. */
export const AUTO: Record<string, string> = { popover: 'auto' };
export const MANUAL: Record<string, string> = { popover: 'manual' };

const GAP = 6;
const px = (n: number): string => `${String(Math.round(n))}px`;

export type Side = 'above' | 'below';

/** Where a popup of a size goes in a window: on the wanted side if it fits, else on the other. */
export function placeFor(
  anchor: Pick<DOMRect, 'bottom' | 'left' | 'right' | 'top' | 'width'>,
  popup: { width: number; height: number },
  { side, align }: { side: Side; align: 'start' | 'center' | 'end' },
  { width, height }: { width: number; height: number },
): { left: number; top: number } {
  const below = anchor.bottom + GAP;
  const above = anchor.top - GAP - popup.height;
  const fitsBelow = below + popup.height <= height;
  const isBelow = side === 'below' ? fitsBelow || above < 0 : above < 0 && fitsBelow;
  const left = {
    start: anchor.left,
    center: anchor.left + (anchor.width - popup.width) / 2,
    end: anchor.right - popup.width,
  }[align];
  return {
    left: Math.max(GAP, Math.min(left, width - popup.width - GAP)),
    top: Math.max(GAP, isBelow ? below : above),
  };
}

/** Keeps an open popup beside its anchor while the page scrolls. Returns what lets it go. */
export function holdBeside(
  popup: HTMLElement,
  anchor: Element,
  where: { side: Side; align: 'start' | 'center' | 'end' },
): () => void {
  const place = (): void => {
    const isRtl = getComputedStyle(anchor).direction === 'rtl';
    const align = isRtl
      ? ({ start: 'end', center: 'center', end: 'start' } as const)[where.align]
      : where.align;
    const size = { width: popup.offsetWidth, height: popup.offsetHeight };
    const { left, top } = placeFor(
      anchor.getBoundingClientRect(),
      size,
      { side: where.side, align },
      { width: document.documentElement.clientWidth, height: innerHeight },
    );
    popup.style.left = px(left);
    popup.style.top = px(top);
  };
  place();
  addEventListener('scroll', place, true);
  addEventListener('resize', place);
  return () => {
    removeEventListener('scroll', place, true);
    removeEventListener('resize', place);
  };
}

/** Keeps a `popover` beside the element before it while it is open. Returns what lets it go. */
export function holdPopover(
  panel: HTMLElement,
  align: 'start' | 'center' | 'end',
  onToggle?: (isOpen: boolean) => void,
): () => void {
  let letGo: (() => void) | undefined;
  const toggled = (): void => {
    letGo?.();
    const anchor = panel.previousElementSibling;
    const isOpen = panel.matches(':popover-open') && anchor !== null;
    letGo = isOpen ? holdBeside(panel, anchor, { side: 'below', align }) : undefined;
    onToggle?.(isOpen);
  };
  panel.addEventListener('toggle', toggled);
  return () => {
    panel.removeEventListener('toggle', toggled);
    letGo?.();
  };
}

/** Shows the list of a field below it, at least as wide, with the item at the keys in sight. */
export function showBeside(popup: HTMLElement | null, field: HTMLElement | null) {
  if (popup === null || field === null) return undefined;
  popup.showPopover();
  popup.style.minWidth = px(field.offsetWidth);
  const letGo = holdBeside(popup, field, { side: 'below', align: 'start' });
  popup.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' });
  return () => {
    letGo();
    if (popup.isConnected) popup.hidePopover();
  };
}

/** For `onMouseDown`: pressing something of a field leaves the focus where the words are typed. */
export const keepFocus = (e: { preventDefault: () => void }): void => e.preventDefault();
