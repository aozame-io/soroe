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
  SWALLOWED.forEach((type) => {
    addEventListener(type, swallow, how);
  });
  addEventListener('click', onClick, how);
  addEventListener('pointerover', onLook, how);
  addEventListener('focusin', onLook, how);
  addEventListener('keydown', onKey, how);
  return () => until.abort();
}

const LONGEST = 40;

/** Far more than what is shown of it, also when a letter is made of many characters. */
const ENOUGH = 1000;

const inOneLine = (text: string): string => text.replaceAll(/\s+/gu, ' ').trim();

/** How its words begin. Not all of them: it may be a table of thousands of rows, and this runs in every frame. */
function startOfText(el: Element): string {
  const texts = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let start = '';
  // oxlint-disable-next-line no-restricted-syntax -- a TreeWalker is read node by node, only until there are enough letters
  while (start.length < ENOUGH && texts.nextNode() !== null)
    start = `${start}${texts.currentNode.textContent ?? ''}`.replaceAll(/\s+/gu, ' ').trimStart();
  return start.slice(0, ENOUGH).trim();
}

/** What a person would call it: its label, its words, or else what it is. */
export function nameOfPicked(el: Element): string {
  const field = 'labels' in el && el.labels instanceof NodeList ? el.labels[0] : undefined;
  const said = [
    el.getAttribute('aria-label'),
    field?.textContent,
    el.matches('input, select, textarea') ? undefined : startOfText(el),
    el.getAttribute('placeholder'),
    el.getAttribute('title'),
    el.getAttribute('alt'),
  ]
    .map((text) => inOneLine((text ?? '').slice(0, ENOUGH)))
    .find((text) => text !== '');
  const name = said ?? el.localName;
  const letters = [...new Intl.Segmenter().segment(name)];
  if (letters.length <= LONGEST) return name;
  return `${name.slice(0, letters[LONGEST - 1]?.index)}…`;
}
