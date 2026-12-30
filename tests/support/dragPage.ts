/** A page to drag on: happy-dom lays nothing out, so the lists and what is in them get their places here. */
import { spyOn } from 'bun:test';

import { flush } from './dom';

/** How high an item is, and how wide one in rows. */
const HIGH = 20;
const WIDE = 50;

/** `data-at="left,top,width,height"` places anything; the items of a list stand below each other in it. */
function boxOf(el: Element): DOMRect {
  const { at } = el instanceof HTMLElement ? el.dataset : {};
  if (at !== undefined) return new DOMRect(...at.split(',').map(Number));
  const list = el.closest<HTMLElement>('[data-at]');
  if (list === null) return new DOMRect(0, 0, 0, 0);
  const own = [...list.children].find((child) => child.contains(el));
  const inFlow = [...list.children].filter(
    (child) =>
      !(child instanceof HTMLElement) ||
      (child.style.display !== 'none' && !/absolute|fixed/u.test(child.style.position)),
  );
  const index = own === undefined ? 0 : inFlow.indexOf(own);
  const { left, top, width } = boxOf(list);
  return list.style.display === 'flex'
    ? new DOMRect(left + index * WIDE, top, WIDE, HIGH)
    : new DOMRect(left, top + index * HIGH, width, HIGH);
}

/** Lets the page answer as if it was laid out. Returns what takes that away again. */
export function layOut(): () => void {
  const boxes = spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function box(
    this: Element,
  ) {
    return boxOf(this);
  });
  const isThere = (el: Element, x: number, y: number): boolean => {
    const { left, right, top, bottom } = boxOf(el);
    const isSeen = el.closest('[data-drag-own], [data-dragging]') === null;
    return isSeen && x >= left && x < right && y >= top && y < bottom;
  };
  Object.assign(document, {
    elementFromPoint: (x: number, y: number) =>
      [...document.body.querySelectorAll('*')].findLast((el) => isThere(el, x, y)) ?? null,
  });
  return () => {
    boxes.mockRestore();
    Reflect.deleteProperty(document, 'elementFromPoint');
  };
}

type Pointer = { type?: string; button?: number; buttons?: number; id?: number };

/** What a mouse or a finger tells the page. */
export async function point(
  kind: 'down' | 'move' | 'up' | 'cancel',
  [x, y]: readonly [x: number, y: number],
  { type = 'mouse', button = 0, buttons = kind === 'up' ? 0 : 1, id = 1 }: Pointer = {},
  on: EventTarget = document.elementFromPoint(x, y) ?? document.body,
): Promise<void> {
  const event = new Event(`pointer${kind}`, { bubbles: true, cancelable: true });
  const more = { clientX: x, clientY: y, pointerType: type, pointerId: id, button, buttons };
  on.dispatchEvent(Object.assign(event, more));
  await flush(1);
}
