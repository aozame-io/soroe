/** Names and value shapes shared by the two halves of the draw addon. */
import type { MessageKey } from '../../client/locales/ja';

export const ADDON_ID = 'soroe/draw';

/** Manager → preview: the pen in hand, or nothing when drawing ends. Payload: a `Pen`. */
export const PEN = `${ADDON_ID}/pen`;
/** Manager → preview: a button of the bar. Payload: an `Act`. */
export const ACT = `${ADDON_ID}/act`;
/** Preview → manager: what the buttons can do now. Payload: a `Can`. */
export const CAN = `${ADDON_ID}/can`;
/** Preview → manager: the preview started, and does not know the pen yet. */
export const READY = `${ADDON_ID}/ready`;
/** Preview → manager: Escape was pressed in the canvas. */
export const CLOSE = `${ADDON_ID}/close`;

/** They are drawn on a page of any color, so each has a line around it (packages/ui/draw/look.ts). */
export const COLORS = [
  ['Red', '#e5232e'],
  ['Yellow', '#ffc400'],
  ['Green', '#16a34a'],
  ['Blue', '#1a73e8'],
  ['Black', '#1b1b1f'],
  ['White', '#ffffff'],
] as const satisfies [MessageKey, string][];

export const WIDTHS = [
  ['Thin', 2],
  ['Medium', 4],
  ['Thick', 8],
] as const satisfies [MessageKey, number][];
