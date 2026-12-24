/**
 * Formulas in texts, written as in draw.io: `\(…\)` in a line, `$$…$$` and `\[…\]` on a line of their own, all of them in
 * TeX, and AsciiMath between backticks. What draws them comes from outside (../math/mathjax.ts), as it is large.
 */
import type { Mark } from '../canvas/marks';

export type FormulaKind = 'line' | 'block' | 'ascii';
/** A formula as marks, in thousandths of the font size, around the start of the line that it stands on. */
export type Formula = {
  readonly width: number;
  /** How far it reaches above and below the line. */
  readonly up: number;
  readonly down: number;
  readonly marks: readonly Mark[];
};
/** Draws a formula; nothing when it cannot be read. */
export type Formulas = (source: string, kind: FormulaKind) => Formula | undefined;

const SIGNS = [
  { open: String.raw`\(`, close: String.raw`\)`, kind: 'line' },
  { open: '$$', close: '$$', kind: 'block' },
  { open: String.raw`\[`, close: String.raw`\]`, kind: 'block' },
  { open: '`', close: '`', kind: 'ascii' },
] as const;

type Found = {
  /** With its signs, and without them. */
  readonly written: string;
  readonly source: string;
  readonly kind: FormulaKind;
};
/** The parts of a text in their order: what is written as it is, and the formulas. */
export function splitAtFormulas(text: string): (string | Found)[] {
  const parts: (string | Found)[] = [];
  let from = 0;
  /** Where each sign comes next, so that a long text is not looked through again for each of them. */
  const next = new Map(SIGNS.map((sign) => [sign, text.indexOf(sign.open)]));
  for (;;) {
    let first: { sign: (typeof SIGNS)[number]; at: number } | undefined;
    for (const [sign, known] of next) {
      const at = known !== -1 && known < from ? text.indexOf(sign.open, from) : known;
      next.set(sign, at);
      if (at !== -1 && (first === undefined || at < first.at)) first = { sign, at };
    }
    if (first === undefined) break;
    const { sign, at } = first;
    const start = at + sign.open.length;
    const end = text.indexOf(sign.close, start);
    if (end === -1) {
      // It is never closed, and so is none after it
      next.set(sign, -1);
      continue;
    }
    if (at > from) parts.push(text.slice(from, at));
    from = end + sign.close.length;
    parts.push({ written: text.slice(at, from), source: text.slice(start, end), kind: sign.kind });
  }
  if (from < text.length) parts.push(text.slice(from));
  return parts;
}
