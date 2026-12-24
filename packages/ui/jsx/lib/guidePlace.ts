/** Where the card of a guide goes: beside what it explains, and never over it while there is room. */

/** `start` and `end` go by the direction of the text: `start` is the left in English. */
export type GuideSide = 'above' | 'below' | 'start' | 'end';

export type Box = Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>;
type Size = { width: number; height: number };

/** Between the card and what it explains, with room for the line around that. */
const GAP = 12;
/** Between the card and the edge of the window. */
const EDGE = 8;

const OPPOSITE = { above: 'below', below: 'above', start: 'end', end: 'start' } as const;
const SIDES = ['below', 'above', 'end', 'start'] as const;

const within = (at: number, size: number, room: number): number =>
  Math.max(EDGE, Math.min(at, room - size - EDGE));

/** The left and top of a card in a window: on the wanted side, else on the first with room for it. */
export function placeGuide(
  target: Box | undefined,
  card: Size,
  room: Size,
  { side = 'below', isRtl = false }: { side?: GuideSide | undefined; isRtl?: boolean } = {},
): { left: number; top: number } {
  const middle = { left: (room.width - card.width) / 2, top: (room.height - card.height) / 2 };
  if (target === undefined)
    return {
      left: within(middle.left, card.width, room.width),
      top: within(middle.top, card.height, room.height),
    };
  const right = target.left + target.width;
  const bottom = target.top + target.height;
  const toLeft = target.left - GAP - card.width;
  const toRight = right + GAP;
  const besideTop = within(
    target.top + (target.height - card.height) / 2,
    card.height,
    room.height,
  );
  const alongLeft = within(target.left + (target.width - card.width) / 2, card.width, room.width);
  const places = {
    above: { left: alongLeft, top: target.top - GAP - card.height },
    below: { left: alongLeft, top: bottom + GAP },
    start: { left: isRtl ? toRight : toLeft, top: besideTop },
    end: { left: isRtl ? toLeft : toRight, top: besideTop },
  };
  const isIn = ({ left, top }: { left: number; top: number }): boolean =>
    left >= EDGE &&
    top >= EDGE &&
    left + card.width <= room.width - EDGE &&
    top + card.height <= room.height - EDGE;
  const found = [side, OPPOSITE[side], ...SIDES].find((one) => isIn(places[one]));
  if (found !== undefined) return places[found];
  // It fills the window: over it, at the end where less of it is in sight
  const isLow = room.height - bottom >= target.top;
  return { left: alongLeft, top: within(isLow ? room.height : 0, card.height, room.height) };
}
