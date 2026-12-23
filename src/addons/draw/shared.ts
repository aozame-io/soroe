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

/** `none` leaves the page to the user, with the drawing over it. */
export type Tool =
  | 'none'
  | 'laser'
  | 'pen'
  | 'line'
  | 'arrow'
  | 'rectangle'
  | 'ellipse'
  | 'text'
  | 'eraser';

/** They are drawn on a page of any color, so each has a line around it (`haloOf`). */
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

export type Pen = { tool: Tool; color: string; width: number };
export type Act = 'undo' | 'redo' | 'clear';
export type Can = { undo: boolean; redo: boolean; clear: boolean };

/** The usual keys: Ctrl/⌘+Z, with Shift for redo, and Ctrl+Y. */
export function historyKey(e: KeyboardEvent): 'undo' | 'redo' | undefined {
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return undefined;
  const key = e.key.toLowerCase();
  if (key === 'z') return e.shiftKey ? 'redo' : 'undo';
  return key === 'y' && !e.shiftKey ? 'redo' : undefined;
}
