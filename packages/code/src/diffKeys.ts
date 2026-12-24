/** How the lines of a diff are named: each is in one of the two texts of a file. */
import type { Row, Side } from './diffRows';
import type { LinePlace } from './places';

/** A place in a diff: plain data, to keep with what the app says about a line. */
export type DiffPlace = LinePlace & {
  /** The text the line is in. A line that did not change is in both; its place is the one after. */
  side: Side;
  /** The name of the file, when the diff says it: a patch can hold several. */
  file?: string;
};

/** The key of a line in one of the texts of the file that is the `file`th in the diff. */
export const keyIn = (file: number, side: Side, line: number): string => `${file} ${side} ${line}`;

/** The key of a row. One that did not change goes by its line after. */
export const keyOfRow = (file: number, { before, after }: Row): string =>
  after === undefined ? keyIn(file, 'before', before ?? 0) : keyIn(file, 'after', after);
