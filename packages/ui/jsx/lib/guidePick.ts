/** Lets the person point at something on the page, without the page doing what it does when pressed. */

import { namedAround } from './guideSelector';

/** What people mean when they press the icon or the words in it. */
const WHOLE =
  'button, a[href], input, select, textarea, summary, label, [role="button"], [role="menuitem"], [role="option"], [role="tab"], [role="checkbox"], [role="switch"], [role="combobox"]';

const SWALLOWED = [
  'pointerdown',
  'pointerup',
  'mousedown',
  'mouseup',
  'touchstart',
  'touchend',
  'dblclick',
  'contextmenu',
] as const;

const stop = (e: Event): void => {
  e.preventDefault();
  e.stopImmediatePropagation();
};

export type GuidePick = {
  /** What is under the pointer, or has the focus. */
  onPoint: (el: Element | undefined) => void;
  onPick: (el: Element) => void;
  onCancel: () => void;
};

/**
 * From now on a press on the page chooses. With Shift it does what it always does, to open a menu or a
 * dialog first. With the keyboard: Tab goes there, and Enter chooses. `own`: our own bar, which works
 * as ever.
 */
export function holdPick(own: HTMLElement, { onPoint, onPick, onCancel }: GuidePick): () => void {
  const at = (e: Event): Element | undefined => {
    const { target } = e;
    if (!(target instanceof Element) || own.contains(target)) return undefined;
    // Nothing to explain: the empty part of the page
    if (target === document.body || target === document.documentElement) return undefined;
    return target.closest(WHOLE) ?? namedAround(target);
  };
  const isOwn = (e: Event): boolean => e.target instanceof Node && own.contains(e.target);
  const isLetThrough = (e: Event): boolean => isOwn(e) || ('shiftKey' in e && e.shiftKey === true);

  const swallow = (e: Event): void => {
    if (!isLetThrough(e)) stop(e);
  };
  const onClick = (e: MouseEvent): void => {
    if (isLetThrough(e)) return;
    stop(e);
    const el = at(e);
    if (el !== undefined) onPick(el);
  };
  const onLook = (e: Event): void => onPoint(at(e));
  const onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') {
      stop(e);
      onCancel();
    } else if ((e.key === 'Enter' || e.key === ' ') && !isLetThrough(e)) {
      stop(e);
      const el = at(e);
      if (el !== undefined) onPick(el);
    }
  };
  // On the window: before every listener of the app
  const until = new AbortController();
  const how = { capture: true, passive: false, signal: until.signal };
  for (const type of SWALLOWED) addEventListener(type, swallow, how);
  addEventListener('click', onClick, how);
  addEventListener('pointerover', onLook, how);
  addEventListener('focusin', onLook, how);
  addEventListener('keydown', onKey, how);
  return () => until.abort();
}

const LONGEST = 40;

/** What a person would call it: its label, its words, or else what it is. */
export function nameOfPicked(el: Element): string {
  const field = 'labels' in el && el.labels instanceof NodeList ? el.labels[0] : undefined;
  const said = [
    el.getAttribute('aria-label'),
    field?.textContent,
    el.matches('input, select, textarea') ? undefined : el.textContent,
    el.getAttribute('placeholder'),
    el.getAttribute('title'),
    el.getAttribute('alt'),
  ]
    .map((text) => (text ?? '').replaceAll(/\s+/gu, ' ').trim())
    .find((text) => text !== '');
  const name = said ?? el.localName;
  const letters = [...new Intl.Segmenter().segment(name)];
  if (letters.length <= LONGEST) return name;
  return `${name.slice(0, letters[LONGEST - 1]?.index)}…`;
}
