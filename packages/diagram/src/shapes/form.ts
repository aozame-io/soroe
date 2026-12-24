/** What a form is, and what the forms are drawn with. */
import type { Box } from '../canvas/geometry';
import { closed, type Path } from './path';

export type Params = Readonly<Record<string, number>>;
/** How a line is drawn where that says something: so many times as wide as the others, and with its own dashes. */
export type Pen = { readonly wide?: number; readonly dash?: readonly number[] };
/** A part of a form: `paper` is filled, `shade` a little darker, `ink` is only a line, and `solid` filled with its color. */
export type Part = {
  readonly path: Path;
  readonly as: 'paper' | 'shade' | 'ink' | 'solid';
  readonly pen?: Pen | undefined;
};
export type Form = {
  /** What is filled, and its edge, which lines end at. */
  readonly outline: (width: number, height: number, params: Params) => Path;
  /** The edge that lines end at, when that is not the outline: in one stroke. */
  readonly edge?: (width: number, height: number, params: Params) => Path;
  /** What is drawn on it. */
  readonly on?: (width: number, height: number, params: Params) => Part[];
  /** How its edge is drawn. */
  readonly pen?: (params: Params) => Pen | undefined;
  /** Where its text goes, when that is not the whole box. */
  readonly inside?: (width: number, height: number, params: Params) => Box;
};

/** `size` as a length, given as one or as a part of the side; never longer than `most` of that side. */
export function cut(params: Params, side: number, part: number, fixed: number, most = 0.5): number {
  const isFixed = params['fixedSize'] === 1;
  const size = params['size'] ?? (isFixed ? fixed : part);
  return Math.max(0, Math.min(isFixed ? size : size * side, side * most));
}
export const lengthOf = (params: Params, name: string, standard: number, most: number): number =>
  Math.max(0, Math.min(params[name] ?? standard, most));

export const ink = (path: Path): Part => ({ path, as: 'ink' });
export const box = (width: number, height: number): Path =>
  closed([0, 0], [width, 0], [width, height], [0, height]);
