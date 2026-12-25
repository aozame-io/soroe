/** A page to drag on: happy-dom lays nothing out, so the lists and what is in them get their places here. */
import { mock, spyOn } from 'bun:test';

import type { DragArea, DragDrop, DragMove, DragOptions } from '@soroe/ui/drag';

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

export type Pointer = { type?: string; button?: number; buttons?: number; id?: number };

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

/** Takes what is at the first place along the others, and lets it go at the last. */
export async function drag(...way: (readonly [x: number, y: number])[]): Promise<void> {
  const [from = [0, 0], ...rest] = way;
  await point('down', from);
  // oxlint-disable-next-line no-restricted-syntax -- one after the other, as a hand does
  for (const at of rest) {
    // oxlint-disable-next-line no-await-in-loop -- as above
    await point('move', at);
  }
  await point('up', way.at(-1) ?? from);
  await flush(1);
}

export const press = (el: Element, key: string, more: KeyboardEventInit = {}): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more });
  el.dispatchEvent(event);
  return event;
};

export const byId = (id: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(
    `[data-drag-item="${id}"], [data-drag-list="${id}"], [data-drop-place="${id}"]`,
  );
  if (el === null) throw new Error(`no ${id}`);
  return el;
};

export const listHtml = (id: string, at: string, items: readonly string[], more = ''): string =>
  `<ul data-drag-list="${id}" data-drag-label="${id.toUpperCase()}" data-at="${at}" ${more}>${items
    .map((item) => `<li data-drag-item="${item}" tabindex="0">${item}</li>`)
    .join('')}</ul>`;

/** The ids of the items of a list, in the order that the user sees now: the room is a `_`. */
export const seen = (list: string): string =>
  [...byId(list).children]
    .filter((el) => el instanceof HTMLElement && el.dataset['dragging'] === undefined)
    .map((el) =>
      el.matches('[data-drag-room]')
        ? '_'
        : ((el instanceof HTMLElement ? el.dataset['dragItem'] : undefined) ?? '?'),
    )
    .join('');

export type Told = {
  root: HTMLElement;
  area: DragArea;
  moves: DragMove[];
  drops: DragDrop[];
  said: string[];
};

/** An app without a framework: it draws a move by moving the elements. */
export function areaWith(
  dragArea: (root: HTMLElement, options: () => DragOptions) => DragArea,
  html: string,
  options: DragOptions = {},
): Told {
  const root = document.createElement('div');
  root.innerHTML = html;
  document.body.append(root);
  const told = { moves: [] as DragMove[], drops: [] as DragDrop[], said: [] as string[] };
  const onMove = mock((move: DragMove) => {
    told.moves.push(move);
    const items = move.ids.map((id) => byId(id));
    const list = byId(move.to.list);
    const rest = [...list.children].filter(
      (el): el is HTMLElement =>
        el instanceof HTMLElement &&
        el.matches('[data-drag-item]') &&
        !move.ids.includes(el.dataset['dragItem'] ?? ''),
    );
    const next = rest[move.to.index];
    if (next === undefined) list.append(...items);
    else next.before(...items);
  });
  const area = dragArea(root, () => ({
    duration: () => 0,
    say: (text) => {
      told.said.push(text);
    },
    onMove,
    onDrop: (drop) => {
      told.drops.push(drop);
    },
    ...options,
  }));
  return { root, area, ...told };
}
