/** Where things are on the screen, and between which of them a pointer is. */

export type Point = { x: number; y: number };
export type Box = { left: number; right: number; top: number; bottom: number };

/** How far a point is outside of a box. */
export const farFrom = (box: Box, { x, y }: Point): number =>
  Math.hypot(Math.max(box.left - x, x - box.right, 0), Math.max(box.top - y, y - box.bottom, 0));

/** The items that are on their way to their place, and the animations that take them there. */
const onTheWay = new Map<Element, Animation>();

/** Where an element is seen now. */
export function seenBox(el: Element): Box {
  const { left, right, top, bottom } = el.getBoundingClientRect();
  return { left, right, top, bottom };
}

/** How far an element is from where it belongs, by itself or because of what it is in. */
function offsetOf(el: Element): Point {
  let [x, y] = [0, 0];
  if (onTheWay.size === 0) return { x, y };
  [...onTheWay.keys()].forEach((moving) => {
    if (!moving.contains(el)) return;
    const parts = getComputedStyle(moving).translate.split(' ');
    x += Number.parseFloat(parts[0] ?? '') || 0;
    y += Number.parseFloat(parts[1] ?? '') || 0;
  });
  return { x, y };
}

/** Where an element belongs, also while it is still on its way there. */
export function restingBox(el: Element): Box {
  const { left, right, top, bottom } = seenBox(el);
  const { x, y } = offsetOf(el);
  return { left: left - x, right: right - x, top: top - y, bottom: bottom - y };
}

function play(el: HTMLElement, { x, y }: Point, duration: number): void {
  const animation = el.animate([{ translate: `${x}px ${y}px` }, { translate: '0 0' }], {
    duration,
    easing: 'ease-out',
  });
  onTheWay.set(el, animation);
  const forget = (): void => {
    if (onTheWay.get(el) === animation) onTheWay.delete(el);
  };
  animation.addEventListener('finish', forget);
  animation.addEventListener('cancel', forget);
}

/** Lets elements come from where they were seen to where they are now. */
export function comeFrom(before: ReadonlyMap<HTMLElement, Box>, duration: number): void {
  [...before.keys()].forEach((el) => {
    onTheWay.get(el)?.cancel();
    onTheWay.delete(el);
  });
  // `animate` is not in every DOM, whatever the types say
  if (duration <= 0 || !('animate' in document.documentElement)) return;
  const ways = new Map(
    [...before].map(([el, from]) => {
      const now = el.getBoundingClientRect();
      return [el, { x: from.left - now.left, y: from.top - now.top }] as const;
    }),
  );
  ways.forEach((way, el) => {
    // What it is in takes it along: only the rest of the way is its own
    let around = el.parentElement;
    // oxlint-disable-next-line no-restricted-syntax -- walks outward to the nearest one that moves
    while (around !== null && !ways.has(around)) around = around.parentElement;
    const along = (around && ways.get(around)) ?? { x: 0, y: 0 };
    const own = { x: way.x - along.x, y: way.y - along.y };
    if (Math.abs(own.x) >= 1 || Math.abs(own.y) >= 1) play(el, own, duration);
  });
}

/**
 * Between which items of a column a height is: how many have their middle above it. By halves, so that
 * a list of ten thousand reads the places of a few.
 */
function gapDown(items: readonly Element[], y: number): number {
  let [from, to] = [0, items.length];
  // oxlint-disable-next-line no-restricted-syntax -- halves the range each time: runs on every move of the pointer
  while (from < to) {
    const at = Math.floor((from + to) / 2);
    const item = items[at];
    if (item === undefined) break;
    const { top, bottom } = restingBox(item);
    if ((top + bottom) / 2 < y) from = at + 1;
    else to = at;
  }
  return from;
}

type Side = 'top' | 'bottom' | 'start' | 'end';
/** A place between items: how many are before it, and the side of which item it is at. */
export type Gap = { index: number; beside: Element | undefined; side: Side };

/** The room that the items make now: how many are before it, and its width. */
export type Making = { index: number; width: number };

/**
 * Over an item in rows: whether the room goes to the end of it. An item that is as wide as the room
 * makes way at once, for then the room comes under the pointer. A wider one does it from its middle,
 * else it would still be under the pointer, and go back.
 */
function isPast(at: number, box: Box, along: number, room: Making): boolean {
  const width = box.right - box.left;
  return at >= room.index
    ? along > Math.max(0, Math.min(width / 2, width - room.width))
    : along > Math.min(width, Math.max(width / 2, room.width));
}

/** In rows: beside the item that is nearest, or above or below one that has its line to itself. */
function gapAcross(items: readonly Element[], point: Point, rtl: boolean, room?: Making): Gap {
  const boxes = items.map((item) => restingBox(item));
  let nearest = 0;
  boxes.forEach((box, at) => {
    const best = boxes[nearest];
    if (best !== undefined && farFrom(box, point) < farFrom(best, point)) nearest = at;
  });
  const box = boxes[nearest];
  if (box === undefined) return { index: 0, beside: undefined, side: 'start' };
  const isAlone =
    boxes.length > 1 &&
    !boxes.some((other) => other !== box && other.top < box.bottom && other.bottom > box.top);
  const isLow = point.y > (box.top + box.bottom) / 2;
  const along = rtl ? box.right - point.x : point.x - box.left;
  const isFar =
    room !== undefined && farFrom(box, point) === 0
      ? isPast(nearest, box, along, room)
      : along > (box.right - box.left) / 2;
  const isAfter = isAlone ? isLow : isFar;
  const sides = isAlone ? (['top', 'bottom'] as const) : (['start', 'end'] as const);
  const side = sides[isAfter ? 1 : 0];
  return { index: nearest + (isAfter ? 1 : 0), beside: items[nearest], side };
}

export function gapAt(
  items: readonly Element[],
  point: Point,
  { inRows, rtl, room }: { inRows: boolean; rtl: boolean; room?: Making | undefined },
): Gap {
  if (inRows) return gapAcross(items, point, rtl, room);
  const index = gapDown(items, point.y);
  const next = items[index];
  return next === undefined
    ? { index, beside: items.at(-1), side: 'bottom' }
    : { index, beside: next, side: 'top' };
}
