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
 * long press, Shift+F10 or the menu key. The keys of a menu move in it, and an action closes it, as
 * do Escape, Tab and a press elsewhere. Returns what takes the listeners away.
 *
 * The popup is a `popover="manual"`, closed from here: a Mac asks for the menu when the button goes
 * down, and the browser would close an `auto` one again when the same button comes up.
 */
export function holdContextMenu(area: HTMLElement): () => void {
  const popup = area.querySelector<HTMLElement>(':scope > [popover]:last-child');
  if (popup === null) return () => undefined;
  let isOpen = false;
  /** What had the focus, which gets it back. */
  let from: Element | null = null;
  const close = (): void => {
    if (!isOpen) return;
    isOpen = false;
    const hadFocus = popup.contains(document.activeElement);
    popup.hidePopover();
    if (hadFocus && from instanceof HTMLElement) from.focus();
  };
  const onAsk = (e: MouseEvent): void => {
    // In the menu itself, the browser's own
    if (e.target instanceof Node && popup.contains(e.target)) return;
    e.preventDefault();
    close();
    from = document.activeElement;
    popup.showPopover();
    isOpen = true;
    // The keyboard says no point: the menu opens at what has the focus
    const box = e.target instanceof Element ? e.target.getBoundingClientRect() : undefined;
    const isByKey = e.button !== 2 && e.clientX === 0 && e.clientY === 0;
    const point =
      isByKey && box !== undefined
        ? { x: box.left, y: box.bottom }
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
      close(); // and on from where the focus was
      return;
    }
    const next = e.key === 'Escape' ? undefined : menuItemForKey(popup, e);
    if (e.key !== 'Escape' && next === undefined) return;
    // Only the menu, not also the dialog it is in
    e.preventDefault();
    e.stopPropagation();
    if (next === undefined) close();
    else next.focus();
  };
  const onClick = (e: MouseEvent): void => {
    // One with a check mark (`menuitemcheckbox`) leaves it open, to choose more
    const item = e.target instanceof Element ? e.target.closest('[role^="menuitem"]') : null;
    if (item?.getAttribute('role') === 'menuitem') close();
  };
  const onPress = (e: Event): void => {
    if (!(e.target instanceof Node && popup.contains(e.target))) close();
  };
  area.addEventListener('contextmenu', onAsk);
  popup.addEventListener('keydown', onKey);
  popup.addEventListener('click', onClick);
  document.addEventListener('pointerdown', onPress, true);
  // What is under the menu moves away from it; another window or the canvas takes the focus
  addEventListener('scroll', close, true);
  addEventListener('resize', close);
  addEventListener('blur', close);
  return () => {
    area.removeEventListener('contextmenu', onAsk);
    popup.removeEventListener('keydown', onKey);
    popup.removeEventListener('click', onClick);
    document.removeEventListener('pointerdown', onPress, true);
    removeEventListener('scroll', close, true);
    removeEventListener('resize', close);
    removeEventListener('blur', close);
    close();
  };
}
