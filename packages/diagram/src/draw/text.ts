/**
 * A text broken into lines, with a place for each piece. Done here and not by the browser, so that the picture in a
 * saved SVG file is the same everywhere: a file with HTML in it is shown by few programs besides browsers.
 */
import type { RichText, Run, TextLook } from '../model';

export type Font = { size: number; family: string; bold: boolean; italic: boolean };
export type Measure = (text: string, font: Font) => number;

type Piece = { readonly run: Run; readonly text: string; readonly width: number };
export type TextLine = {
  readonly pieces: readonly Piece[];
  readonly width: number;
  readonly size: number;
};
/** From one line to the next, in font sizes. */
export const LINE_HEIGHT = 1.2;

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

/** Breaks the text at its line breaks, and at `width` when that is given. */
export function broken(
  text: RichText,
  look: TextLook,
  measure: Measure,
  width?: number,
): TextLine[] {
  const lines: TextLine[] = [];
  let pieces: Piece[] = [];
  let long = 0;
  let size = 0;
  const finish = (): void => {
    // A space at the end of a line takes no room
    while (pieces.at(-1)?.text.trim() === '') long -= pieces.pop()?.width ?? 0;
    lines.push({ pieces: merged(pieces), width: long, size: size === 0 ? look.size : size });
    pieces = [];
    long = 0;
    size = 0;
  };
  for (const run of text) {
    const font = fontOf(run, look);
    for (const [part] of run.text.matchAll(PARTS)) {
      if (part === '\n') {
        finish();
        continue;
      }
      const wide = measure(part, font);
      const isSpace = part.trim() === '';
      if (width !== undefined && !isSpace && pieces.length > 0 && long + wide > width + 0.01)
        finish();
      // Nor does one where a line was broken
      if (isSpace && pieces.length === 0 && lines.length > 0 && width !== undefined) continue;
      pieces.push({ run, text: part, width: wide });
      long += wide;
      size = Math.max(size, font.size);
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
    if (last?.run === piece.run)
      out[out.length - 1] = {
        run: piece.run,
        text: last.text + piece.text,
        width: last.width + piece.width,
      };
    else out.push(piece);
  }
  return out;
}
export const heightOf = (lines: readonly TextLine[]): number =>
  lines.reduce((sum, { size }) => sum + size * LINE_HEIGHT, 0);
