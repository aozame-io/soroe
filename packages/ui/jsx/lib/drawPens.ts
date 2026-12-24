/** The colors and widths of `DrawArea`. Each color has a line around it, so it is seen on a photo of any color. */
import type { DrawWords } from './wordsDraw';

export const COLORS = [
  ['red', '#e5232e'],
  ['yellow', '#ffc400'],
  ['green', '#16a34a'],
  ['blue', '#1a73e8'],
  ['black', '#1b1b1f'],
  ['white', '#ffffff'],
] as const satisfies (readonly [keyof DrawWords['drawColors'], string])[];

export const WIDTHS = [
  ['thin', 2],
  ['medium', 4],
  ['thick', 8],
] as const satisfies (readonly [keyof DrawWords['drawWidths'], number])[];
