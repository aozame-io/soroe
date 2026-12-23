import { menuItemForKey } from '../../src/keys';

const EDGE = 6;
const within = (start: number, size: number, room: number): number =>
  Math.max(EDGE, Math.min(start, room - size - EDGE));

/** Where a menu of a size opens for a point: at it, and moved back into the window where it would leave. */
export function placeAt(
  point: { x: number; y: number },
  menu: { width: number; height: number },
  { width, height }: { width: number; height: number },
): { left: number; top: number } {
  return { left: within(point.x, menu.width, width), top: within(point.y, menu.height, height) };
}

/**
 * Opens the popup at the end of `area` where the context menu is asked for in it: a right click, a
 * long press, Shift+F10 or the menu key. The keys of a menu move in it, and an action closes it.
 * Returns what takes the listeners away.
 */
export function holdContextMenu(area: HTMLElement): () => void {
  const popup = area.querySelector<HTMLElement>(':scope > [popover]:last-child');
  if (popup === null) return () => undefined;
  // Asked of the browser once: opening one that is open throws
  let isOpen = false;
  const close = (): void => {
    if (isOpen) popup.hidePopover();
    isOpen = false;
  };
  const onToggle = (e: Event): void => {
    if ('newState' in e && e.newState === 'closed') isOpen = false;
  };
  const onAsk = (e: MouseEvent): void => {
    // In the menu itself, the browser's own
    if (e.target instanceof Node && popup.contains(e.target)) return;
    e.preventDefault();
    close();
    popup.showPopover();
    isOpen = true;
    // The keyboard says no point: the menu opens at what has the focus
    const from = e.target instanceof Element ? e.target.getBoundingClientRect() : undefined;
    const isByKey = e.button !== 2 && e.clientX === 0 && e.clientY === 0;
    const point =
      isByKey && from !== undefined
        ? { x: from.left, y: from.bottom }
        : { x: e.clientX, y: e.clientY };
    const { left, top } = placeAt(
      point,
      { width: popup.offsetWidth, height: popup.offsetHeight },
      { width: document.documentElement.clientWidth, height: innerHeight },
    );
    popup.style.left = `${String(Math.round(left))}px`;
    popup.style.top = `${String(Math.round(top))}px`;
    popup.querySelector<HTMLElement>('[role^="menuitem"]:not(:disabled)')?.focus();
  };
  const onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Tab') {
      close();
      return;
    }
    const next = menuItemForKey(popup, e);
    if (next === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    next.focus();
  };
  const onClick = (e: MouseEvent): void => {
    // One with a check mark (`menuitemcheckbox`) leaves it open, to choose more
    const item = e.target instanceof Element ? e.target.closest('[role^="menuitem"]') : null;
    if (item?.getAttribute('role') === 'menuitem') close();
  };
  area.addEventListener('contextmenu', onAsk);
  popup.addEventListener('keydown', onKey);
  popup.addEventListener('click', onClick);
  popup.addEventListener('toggle', onToggle);
  // What is under the menu moves away from it
  addEventListener('scroll', close, true);
  addEventListener('resize', close);
  return () => {
    area.removeEventListener('contextmenu', onAsk);
    popup.removeEventListener('keydown', onKey);
    popup.removeEventListener('click', onClick);
    popup.removeEventListener('toggle', onToggle);
    close();
    removeEventListener('scroll', close, true);
    removeEventListener('resize', close);
  };
}
