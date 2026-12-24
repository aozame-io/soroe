/** What a `BusyArea` stops while it is busy, and what it lets through. */

/** Everything that changes a value, presses something or sends a form. Moving the focus is not in it. */
export const BLOCKED = [
  'click',
  'dblclick',
  'mousedown',
  'pointerdown',
  'keydown',
  'beforeinput',
  'paste',
  'cut',
  'drop',
  'dragstart',
  'submit',
] as const;

/** Keys that change nothing: going on to the next control, and leaving what is around the area. */
const FREE_KEYS = new Set(['Tab', 'Escape', 'F6']);

/**
 * Whether an event goes on as if the area were not busy: a key that only moves, or anything in the
 * sign of the area itself, where the button that cancels is.
 */
export function keepsWorking(e: Event): boolean {
  if (e.target instanceof Element && e.target.closest('[data-busy-works]') !== null) return true;
  return e.type === 'keydown' && 'key' in e && typeof e.key === 'string' && FREE_KEYS.has(e.key);
}
