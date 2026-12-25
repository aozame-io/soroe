/** The mouse, pen, finger and keyboard of someone who draws. The page below sees none of it. */
import type { Point } from './shapes';

/** What a tool does. Points are those of the window. */
export type Hands = {
  down: (p: Point, shift: boolean) => void;
  move: (p: Point, shift: boolean) => void;
  up: (p: Point, shift: boolean) => void;
  /** Whether something is being drawn. */
  busy: () => boolean;
  /** The pointer left the canvas. */
  leave: () => void;
  /** Drops what is being drawn. False when there was nothing. */
  cancel: () => boolean;
  /** Escape, with nothing to drop. */
  close: () => void;
  act: (act: 'undo' | 'redo') => void;
};

/** Where the keyboard is, shown while it draws. */
type Cross = { show: (p: Point) => void; hide: () => void };

type Options = {
  glass: HTMLElement;
  /** The field of a text that is being written: it gets its own events. */
  field: () => HTMLElement | undefined;
  hands: Hands;
  cross: Cross;
  historyKey: (e: KeyboardEvent) => 'undo' | 'redo' | undefined;
  reach: Reach;
};

/**
 * What of the page is for drawing.
 * - `page`: all of it, the keys too
 * - `part`: the glass covers a part of the page only. What happens beside it is the page's, and so are
 *   the keys but Escape (the page has its own for undo and redo, and its buttons are used with the others)
 * - `area`: the glass is one element of an app among others. It has the focus while someone draws, and
 *   the keys are for drawing only then
 */
export type Reach = 'page' | 'part' | 'area';

const BLOCKED = [
  'pointerdown',
  'pointermove',
  'pointerup',
  'pointercancel',
  'mousedown',
  'mousemove',
  'mouseup',
  'click',
  'dblclick',
  'contextmenu',
  'touchstart',
  'touchmove',
  'touchend',
  // A dialog that keeps the focus would take it from the field for a text
  'focusin',
  'focusout',
];

const STEP = 10;
const BIG_STEP = 50;
const ARROWS: Record<string, Point> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

/** What two fingers scroll: the innermost part of the page that can. */
function scrollableAt({ x, y }: Point, glass: Element): Element {
  const root = glass.getRootNode();
  const host = root instanceof ShadowRoot ? root.host : glass;
  let el = document.elementsFromPoint(x, y).find((e) => e !== host) ?? null;
  // oxlint-disable-next-line no-restricted-syntax -- walks outward to the first box that scrolls
  while (el !== null) {
    const room = el.scrollHeight > el.clientHeight;
    if (room && /auto|scroll/u.test(getComputedStyle(el).overflowY)) return el;
    el = el.parentElement;
  }
  return document.scrollingElement ?? document.documentElement;
}

/** In a field of the page: the key is for what is written there. */
const isTyping = (e: Event): boolean =>
  e.target instanceof Element &&
  e.target.closest('input, textarea, select, [contenteditable]') !== null;

/** Takes the events until the returned function is called. */
export function takeHands({ glass, field, hands, cross, historyKey, reach }: Options): () => void {
  const stopping = new AbortController();
  const options = { capture: true, passive: false, signal: stopping.signal };
  /** The pointer that draws. */
  let drawing: number | undefined;
  const fingers = new Map<number, Point>();
  /** Two fingers scroll, and so does a hand next to a pen. */
  let scrolling: Element | undefined;
  let penUsed = false;
  let keyboard: Point | undefined;
  let keyDown = false;

  const inField = (e: Event): boolean => {
    const el = field();
    return el !== undefined && e.composedPath().includes(el);
  };
  // What a play function does to the story is not the user's
  const isUsers = (e: Event): boolean =>
    reach === 'page'
      ? e.isTrusted || e.composedPath().includes(glass)
      : e.composedPath().includes(glass);

  const leaveKeyboard = (): void => {
    if (keyDown) hands.cancel();
    keyDown = false;
    keyboard = undefined;
    cross.hide();
  };
  const down = (e: PointerEvent): void => {
    leaveKeyboard();
    const p = { x: e.clientX, y: e.clientY };
    if (e.pointerType === 'pen') penUsed = true;
    if (e.pointerType === 'touch') {
      fingers.set(e.pointerId, p);
      if (penUsed || fingers.size > 1) {
        if (!penUsed) {
          hands.cancel();
          drawing = undefined;
        }
        scrolling ??= scrollableAt(p, glass);
        return;
      }
    }
    if (e.button !== 0 || drawing !== undefined) return;
    drawing = e.pointerId;
    // For the keys
    if (reach === 'area') glass.focus({ preventScroll: true });
    else globalThis.focus();
    try {
      glass.setPointerCapture(e.pointerId); // goes on outside the canvas
    } catch {
      // the pointer is already up
    }
    hands.down(p, e.shiftKey);
  };
  const move = (e: PointerEvent): void => {
    const last = fingers.get(e.pointerId);
    if (last !== undefined) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (scrolling !== undefined && last !== undefined) {
      scrolling.scrollBy({
        left: (last.x - e.clientX) / fingers.size,
        top: (last.y - e.clientY) / fingers.size,
        behavior: 'instant',
      });
      return;
    }
    if (drawing !== undefined && drawing !== e.pointerId) return;
    // All that the browser saw since the last frame, for a smooth line
    const steps = drawing !== undefined && 'getCoalescedEvents' in e ? e.getCoalescedEvents() : [];
    (steps.length === 0 ? [e] : steps).forEach(({ clientX, clientY }) => {
      hands.move({ x: clientX, y: clientY }, e.shiftKey);
    });
  };
  const up = (e: PointerEvent): void => {
    fingers.delete(e.pointerId);
    if (fingers.size === 0) scrolling = undefined;
    if (drawing !== e.pointerId) return;
    drawing = undefined;
    if (e.type === 'pointercancel') hands.cancel();
    else hands.up({ x: e.clientX, y: e.clientY }, e.shiftKey);
    if (e.pointerType === 'touch') hands.leave();
  };
  const onPointer: Record<string, (e: PointerEvent) => void> = {
    pointerdown: down,
    pointermove: move,
    pointerup: up,
    pointercancel: up,
  };

  const edges = (): { left: number; top: number; right: number; bottom: number } =>
    reach === 'area'
      ? glass.getBoundingClientRect()
      : { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
  const middle = (): Point => {
    const { left, top, right, bottom } = edges();
    return { x: (left + right) / 2, y: (top + bottom) / 2 };
  };
  const steer = (by: Point, e: KeyboardEvent): void => {
    const { left, top, right, bottom } = edges();
    const from = keyboard ?? middle();
    const step = e.shiftKey ? BIG_STEP : STEP;
    keyboard = {
      x: Math.max(left, Math.min(right, from.x + by.x * step)),
      y: Math.max(top, Math.min(bottom, from.y + by.y * step)),
    };
    cross.show(keyboard);
    hands.move(keyboard, false);
  };
  /** Enter and Space put the pen down, and lift it again. */
  const press = (): void => {
    keyboard ??= middle();
    cross.show(keyboard);
    if (!keyDown) hands.down(keyboard, false);
    // A text has nothing to draw: it opens at once
    keyDown = !keyDown && hands.busy();
    if (!keyDown) hands.up(keyboard, false);
  };
  const onKey = (e: KeyboardEvent): void => {
    if (reach === 'part') {
      if (e.key !== 'Escape' || inField(e) || isTyping(e)) return;
      if (!hands.cancel()) hands.close();
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    if (inField(e) || !isUsers(e)) return;
    const act = historyKey(e);
    const arrow = ARROWS[e.key];
    const plain = !e.ctrlKey && !e.metaKey && !e.altKey;
    if (act !== undefined) hands.act(act);
    else if (!plain) return;
    else if (arrow !== undefined) steer(arrow, e);
    else if (e.key === 'Enter' || e.key === ' ') press();
    else if (e.key === 'Escape') {
      keyDown = false;
      if (!hands.cancel()) hands.close();
    } else return;
    e.preventDefault();
    e.stopImmediatePropagation();
  };

  BLOCKED.forEach((type) => {
    // What is around the glass may want to know where the focus is
    if (reach === 'area' && type.startsWith('focus')) return;
    globalThis.addEventListener(
      type,
      (e: Event) => {
        if (inField(e) || !isUsers(e)) return;
        e.stopImmediatePropagation();
        if (e.cancelable) e.preventDefault();
        if (e instanceof PointerEvent) onPointer[type]?.(e);
      },
      options,
    );
  });
  globalThis.addEventListener('keydown', onKey, options);
  // The wheel goes on scrolling the part of the page below the glass
  if (reach === 'part')
    glass.addEventListener(
      'wheel',
      (e) => {
        scrollableAt({ x: e.clientX, y: e.clientY }, glass).scrollBy({
          left: e.deltaX,
          top: e.deltaY,
          behavior: 'instant',
        });
      },
      { passive: true, signal: stopping.signal },
    );
  const whole = reach === 'area' ? glass : document.documentElement;
  whole.addEventListener('pointerleave', () => hands.leave(), { signal: stopping.signal });
  if (reach === 'area') glass.addEventListener('blur', leaveKeyboard, { signal: stopping.signal });
  return () => {
    stopping.abort();
    leaveKeyboard();
  };
}
