/** How large a shape has to be for its text. */
import { broken, heightOf, type Measure } from '../draw/text';
import { richOf, TEXT_LOOK, type TextLook } from '../model';
import { breaksIn } from './lines';
import type { SketchNode } from './sketch';

export type Size = { readonly width: number; readonly height: number };

/** The height of a title and of a row in a table. */
export const ROW = 26;
/** The room for the rule between two blocks of rows. */
export const RULE = 8;
/** Longer texts go on in the next line. */
const LONGEST = 200;
/** Of the box, the part that a text can stand in, where that is not all of it. */
const INNER: Readonly<Record<string, readonly [number, number]>> = {
  rhombus: [0.55, 0.55],
  ellipse: [0.72, 0.72],
  circle: [0.72, 0.72],
  doubleEllipse: [0.65, 0.65],
  sumEllipse: [0.65, 0.65],
  triangle: [0.5, 0.45],
  cloud: [0.6, 0.55],
  hexagon: [0.7, 1],
  note: [0.75, 1],
  parallelogram: [0.7, 1],
  trapezoid: [0.7, 1],
  manualOperation: [0.7, 1],
  step: [0.7, 1],
  process: [0.8, 1],
  dataStorage: [0.75, 1],
  collate: [0.4, 0.4],
  document: [1, 0.7],
  multiDocument: [0.85, 0.6],
  cylinder: [1, 0.6],
  tape: [1, 0.6],
};
const ROUND = new Set(['circle', 'doubleEllipse', 'sumEllipse']);
const up = (long: number): number => Math.ceil(long / 10) * 10;

const textSize = (text: string, look: TextLook, measure: Measure, width?: number): Size => {
  const lines = broken(richOf(text), look, measure, width);
  return { width: Math.max(0, ...lines.map((line) => line.width)), height: heightOf(lines) };
};
export const titleHeight = (label: string): number => ROW + 14 * breaksIn(label);

export function sizeOf(node: SketchNode, measure: Measure): Size {
  if (node.size !== undefined) return node.size;
  const { label, rows, shape } = node;
  if (rows !== undefined) {
    const title = textSize(label, { ...TEXT_LOOK, bold: true }, measure).width;
    const widths = rows.flat().map((row) => textSize(row, TEXT_LOOK, measure).width);
    return {
      width: up(Math.max(100, title + 20, ...widths.map((width) => width + 16))),
      height: titleHeight(label) + rows.flat().length * ROW + Math.max(0, rows.length - 1) * RULE,
    };
  }
  const { width, height } = textSize(label, TEXT_LOOK, measure, LONGEST);
  if (shape === 'person') return { width: 30, height: 60 };
  if (shape === 'text') return { width: up(width + 10), height: up(height + 6) };
  return boxFor(shape, { width, height });
}
/** The box of a form that a text of this size stands in. */
export function boxFor(shape: string, { width, height }: Size): Size {
  const [across, down] = INNER[shape] ?? [1, 1];
  const size = {
    width: Math.max(80, up((width + 24) / across)),
    height: Math.max(40, up((height + 20) / down)),
  };
  const side = Math.max(ROUND.has(shape) ? 50 : 0, up((Math.hypot(width, height) + 16) / 0.9));
  return ROUND.has(shape) ? { width: side, height: side } : size;
}
