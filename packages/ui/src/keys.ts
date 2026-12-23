/**
 * The keyboard patterns of the ARIA Authoring Practices, on the elements themselves: the DOM
 * functions and the JSX components share them.
 */

/** What is used of a key event, which each framework types in its own way. */
export type KeyEvent = Pick<
  KeyboardEvent,
  'altKey' | 'ctrlKey' | 'currentTarget' | 'key' | 'metaKey' | 'preventDefault' | 'stopPropagation'
>;

const isShortcut = (e: KeyEvent): boolean => e.altKey || e.ctrlKey || e.metaKey;

/** Takes the key: the page neither scrolls nor runs a shortcut for it. */
function take(e: KeyEvent): void {
  e.preventDefault();
  e.stopPropagation();
}

const all = (el: Element, selector: string): HTMLElement[] => [
  ...el.querySelectorAll<HTMLElement>(selector),
];

/** One on, one back (both go round), the first or the last. `at` is -1 when the focus is not on one. */
function step(items: HTMLElement[], at: number, to: 'next' | 'previous' | 'first' | 'last') {
  if (to === 'next') return items[(at + 1) % items.length];
  if (to === 'previous') return items.at(at <= 0 ? -1 : at - 1);
  return to === 'first' ? items[0] : items.at(-1);
}

/** On a tab: the arrows, Home and End go to another one and choose it. Tab leaves the row. */
export function onTabKey(e: KeyEvent): void {
  if (!(e.currentTarget instanceof HTMLElement) || isShortcut(e)) return;
  const row = e.currentTarget.closest('[role="tablist"]');
  if (row === null) return;
  const back = getComputedStyle(row).direction === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
  const forward = back === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';
  const moves = { [back]: 'previous', [forward]: 'next', Home: 'first', End: 'last' } as const;
  const move = moves[e.key];
  if (move === undefined) return;
  const tabs = all(row, '[role="tab"]:not(:disabled)');
  const next = step(tabs, tabs.indexOf(e.currentTarget), move);
  if (next === undefined) return;
  take(e);
  next.focus();
  next.click();
}

const MENU_ITEMS = '[role^="menuitem"]:not(:disabled)';
const MENU_MOVES: Partial<Record<string, 'next' | 'previous' | 'first' | 'last'>> = {
  ArrowDown: 'next',
  ArrowUp: 'previous',
  Home: 'first',
  End: 'last',
};

/** The item a key goes to in a menu: arrows, Home, End, or the next one that starts with the letter. */
export function menuItemForKey(menu: Element, e: KeyEvent): HTMLElement | undefined {
  if (isShortcut(e)) return undefined;
  const items = all(menu, MENU_ITEMS);
  const { activeElement } = document;
  const at = activeElement instanceof HTMLElement ? items.indexOf(activeElement) : -1;
  const move = MENU_MOVES[e.key];
  if (move !== undefined) return step(items, at, move);
  if (e.key.length !== 1 || e.key === ' ') return undefined;
  const letter = e.key.toLowerCase();
  return [...items.slice(at + 1), ...items.slice(0, at + 1)].find((item) =>
    item.textContent.trim().toLowerCase().startsWith(letter),
  );
}

const EDGE = 8;
/** Between the button and a menu that floats. */
const GAP = 4;
const within = (start: number, size: number, room: number): number =>
  Math.max(EDGE, Math.min(start, room - size - EDGE));

/**
 * Puts the open menu of a bar (`position: fixed`, so that a box that scrolls does not clip it) below
 * its button, and inside the window. One that `floats` becomes fixed here: without JavaScript nothing
 * could place it. Where there is no room below, it goes above.
 */
function placePopup(details: HTMLDetailsElement, floats?: 'start' | 'end'): void {
  const [summary, popup] = details.children;
  if (!details.open || summary === undefined || !(popup instanceof HTMLElement)) return;
  if (floats !== undefined) Object.assign(popup.style, { position: 'fixed', inset: 'auto' });
  if (getComputedStyle(popup).position !== 'fixed') return;
  const at = summary.getBoundingClientRect();
  const { width, height } = popup.getBoundingClientRect();
  const isRtl = getComputedStyle(details).direction === 'rtl';
  const isAtRight = floats !== undefined && (floats === 'end') !== isRtl;
  const isAbove =
    floats !== undefined &&
    at.bottom + GAP + height > innerHeight - EDGE &&
    at.top - GAP - height >= EDGE;
  const gap = floats === undefined ? 0 : GAP;
  popup.style.left = `${within(isAtRight ? at.right - width : at.left, width, innerWidth)}px`;
  popup.style.top = `${within(isAbove ? at.top - gap - height : at.bottom + gap, height, innerHeight)}px`;
}

/**
 * Makes a `<details>` behave as a menu button: Escape, a click elsewhere and leaving with Tab close
 * it. With a `role="menu"` in it, also the keys of a menu, and choosing an action closes it.
 * Returns what takes the listeners away.
 */
export function holdMenu(details: HTMLDetailsElement, floats?: 'start' | 'end'): () => void {
  const summary = details.querySelector('summary');
  const menu = (): Element | null => details.querySelector('[role="menu"]');
  const closeToButton = (): void => {
    details.open = false;
    summary?.focus();
  };
  const onPointer = (e: Event): void => {
    if (!details.isConnected) stop();
    else if (e.target instanceof Node && !details.contains(e.target)) details.open = false;
  };
  const onFocusOut = (e: FocusEvent): void => {
    if (e.relatedTarget instanceof Node && !details.contains(e.relatedTarget)) details.open = false;
  };
  const onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') {
      if (!details.open) return;
      take(e);
      closeToButton();
      return;
    }
    const list = menu();
    if (list === null || (!details.open && e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    const next = menuItemForKey(list, e);
    if (e.key === 'Tab' && details.open) closeToButton(); // and on from the button
    if (next === undefined) return;
    take(e);
    details.open = true;
    next.focus();
  };
  const onClick = (e: MouseEvent): void => {
    const list = menu();
    if (list === null || !(e.target instanceof Element)) return;
    if (list.contains(e.target)) {
      if (e.target.closest('[role="menuitem"]') !== null) closeToButton();
    } else if (e.detail === 0 && !details.open && !e.defaultPrevented) {
      // Opened with Enter, Space or a screen reader: on to the first action
      e.preventDefault();
      details.open = true;
      all(list, MENU_ITEMS)[0]?.focus();
    }
  };
  const onBlur = (): void => {
    details.open = false;
  };
  const onToggle = (): void => placePopup(details, floats);
  /** What floats goes with its button. Scrolling in the menu itself moves nothing. */
  const onScroll = (e: Event): void => {
    const isInMenu = e.target instanceof Element && details.contains(e.target);
    if (details.open && !isInMenu) placePopup(details, floats);
  };
  if (floats !== undefined) document.addEventListener('scroll', onScroll, true);
  document.addEventListener('pointerdown', onPointer);
  details.addEventListener('toggle', onToggle);
  // The canvas is another document: a press in it is seen only as the window losing the focus
  globalThis.addEventListener('blur', onBlur);
  details.addEventListener('focusout', onFocusOut);
  details.addEventListener('keydown', onKey);
  details.addEventListener('click', onClick);
  function stop(): void {
    document.removeEventListener('pointerdown', onPointer);
    document.removeEventListener('scroll', onScroll, true);
    globalThis.removeEventListener('blur', onBlur);
    details.removeEventListener('toggle', onToggle);
    details.removeEventListener('focusout', onFocusOut);
    details.removeEventListener('keydown', onKey);
    details.removeEventListener('click', onClick);
  }
  return stop;
}
