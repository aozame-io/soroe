/**
 * A text broken into lines, with a place for each piece. Done here and not by the browser, so that the picture in a
 * saved SVG file is the same everywhere: a file with HTML in it is shown by few programs besides browsers.
 */
import type { Page, RichText, Run, TextLook } from '../model';
import { splitAtFormulas, type Formula, type Formulas } from './formulas';

export type Font = { size: number; family: string; bold: boolean; italic: boolean };
export type Measure = {
  (text: string, font: Font): number;
  /** Draws the formulas in the texts. Left out, they stay as they are written. */
  readonly formulas?: Formulas | undefined;
};
/** The same measure that also knows formulas, or none. */
export function withFormulas(measure: Measure, formulas: Formulas | undefined): Measure {
  if (measure.formulas === formulas) return measure;
  const bare = (text: string, font: Font): number => measure(text, font);
  return Object.assign(bare, { formulas });
}
/** How the texts of a page are measured: a page says whether there are formulas in it. */
export const measureOn = (page: Page, measure: Measure): Measure =>
  page.math === true ? measure : withFormulas(measure, undefined);

type Piece = {
  readonly run: Run;
  readonly text: string;
  readonly width: number;
  readonly formula?: Formula | undefined;
  readonly size: number;
};
export type TextLine = {
  readonly pieces: readonly Piece[];
  readonly width: number;
  /** From the top of this line to that of the next, and to what the letters stand on. */
  readonly height: number;
  readonly base: number;
};
/** From one line to the next, in font sizes. */
const LINE_HEIGHT = 1.2;

const WIDE =
  /[\u{1100}-\u{115F}\u{2E80}-\u{A4CF}\u{AC00}-\u{D7A3}\u{F900}-\u{FAFF}\u{FE30}-\u{FE6F}\u{FF00}-\u{FF60}\u{FFE0}-\u{FFE6}\u{1F300}-\u{1FAFF}\u{20000}-\u{3FFFD}]/u;

/** About how wide a text is, where there is no canvas to ask: on a server. */
export const guessed: Measure = (text, { size, bold }) => {
  let ems = 0;
  for (const char of text)
    ems += WIDE.test(char)
      ? 1
      : /[iljtfrI.,:;'|!()[\] ]/u.test(char)
        ? 0.3
        : /[A-ZmwMW@%]/u.test(char)
          ? 0.72
          : 0.54;
  return ems * size * (bold ? 1.06 : 1);
};

/** The fonts asked for, and what every device has after them. */
export const familyOf = (family: string): string => `${family}, Arial, sans-serif`;

/** Asks a canvas of the page, and remembers the answers. */
export function measuring(page: Document): Measure {
  const context = page.createElement('canvas').getContext('2d');
  if (context === null) return guessed;
  const known = new Map<string, number>();
  return (text, font) => {
    const css = `${font.italic ? 'italic ' : ''}${font.bold ? 'bold ' : ''}${String(font.size)}px ${familyOf(font.family)}`;
    const key = `${css}\n${text}`;
    const before = known.get(key);
    if (before !== undefined) return before;
    context.font = css;
    const { width } = context.measureText(text);
    if (known.size > 20_000) known.clear();
    known.set(key, width);
    return width;
  };
}

const fontOf = (run: Run, look: TextLook): Font => ({
  size: run.size ?? look.size,
  family: look.family,
  bold: run.bold ?? look.bold,
  italic: run.italic ?? look.italic,
});

/**
 * Where a line may end: after a space, and between Japanese or Chinese characters, but not before a closing sign or a small
 * kana, nor after an opening bracket.
 */
const CLOSING = String.raw`、。，．・：；？！ー」』）】〕〉》ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ々…‥,.:;?!)\]}`;
const OPENING = '「『（【〔〈《([{';
const PARTS = new RegExp(
  `\\n|[^\\S\\n]+|[${OPENING}]*${WIDE.source}[${CLOSING}]*|(?:(?!${WIDE.source})\\S)+`,
  'gu',
);

/** The room above and below a formula, in font sizes. */
const AIR = 0.1;
function lineOf(all: readonly Piece[], standard: number): TextLine {
  const pieces = [...all];
  // A space at the end of a line takes no room
  while (pieces.at(-1)?.text.trim() === '') pieces.pop();
  const size = Math.max(0, ...all.map((piece) => piece.size)) || standard;
  // The letters stand on a line that is about a third of their size below the middle
  let base = (size * LINE_HEIGHT) / 2 + size * 0.35;
  let below = size * LINE_HEIGHT - base;
  for (const { formula, size: own } of pieces) {
    if (formula === undefined) continue;
    base = Math.max(base, (formula.up / 1000 + AIR) * own);
    below = Math.max(below, (formula.down / 1000 + AIR) * own);
  }
  const width = pieces.reduce((sum, piece) => sum + piece.width, 0);
  return { pieces: merged(pieces), width, height: base + below, base };
}

/** Breaks the text at its line breaks, and at `width` when that is given. */
export function broken(
  text: RichText,
  look: TextLook,
  measure: Measure,
  width?: number,
): TextLine[] {
  const { formulas } = measure;
  const lines: TextLine[] = [];
  let pieces: Piece[] = [];
  let long = 0;
  /** After a formula on a line of its own, what comes next begins another. */
  let isFull = false;
  const finish = (): void => {
    lines.push(lineOf(pieces, look.size));
    pieces = [];
    long = 0;
    isFull = false;
  };
  const add = (piece: Piece): void => {
    const isSpace = piece.text.trim() === '';
    const isOver = width !== undefined && !isSpace && long + piece.width > width + 0.01;
    if (isFull || (isOver && pieces.length > 0)) finish();
    // Nor does one where a line was broken
    if (isSpace && pieces.length === 0 && lines.length > 0 && width !== undefined) return;
    pieces.push(piece);
    long += piece.width;
  };
  const addWords = (words: string, run: Run, font: Font): void => {
    for (const [part] of words.matchAll(PARTS))
      if (part === '\n') finish();
      else add({ run, text: part, width: measure(part, font), size: font.size });
  };
  for (const run of text) {
    const font = fontOf(run, look);
    const { size } = font;
    for (const part of formulas === undefined ? [run.text] : splitAtFormulas(run.text)) {
      const formula =
        typeof part === 'string' ? undefined : formulas?.(part.source.trim(), part.kind);
      if (typeof part === 'string' || formula === undefined) {
        addWords(typeof part === 'string' ? part : part.written, run, font);
        continue;
      }
      const isBlock = part.kind === 'block';
      if (isBlock && pieces.length > 0) finish();
      add({ run, text: part.written, width: (formula.width * size) / 1000, size, formula });
      isFull = isBlock;
    }
  }
  if (text.length > 0) finish();
  return lines;
}

/** Pieces of one run beside each other as one, so that the letters stand as the font has them. */
function merged(pieces: readonly Piece[]): Piece[] {
  const out: Piece[] = [];
  for (const piece of pieces) {
    const last = out.at(-1);
    const isLetters = piece.formula === undefined && last?.formula === undefined;
    if (isLetters && last?.run === piece.run)
      out[out.length - 1] = {
        ...last,
        text: last.text + piece.text,
        width: last.width + piece.width,
      };
    else out.push(piece);
  }
  return out;
}
export const heightOf = (lines: readonly TextLine[]): number =>
  lines.reduce((sum, { height }) => sum + height, 0);
