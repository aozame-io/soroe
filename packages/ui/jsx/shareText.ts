/**
 * Fits a text into a box of a picture without measuring it: whoever draws the picture on a server has no
 * page to measure in. The widths are those of a bold sans-serif, rounded up.
 */

/** Written without spaces, and as wide as it is high; it may break after each letter. */
const WIDE =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Emoji_Presentation}\u3000-\u30FF\uFF01-\uFF60]/u;
const NARROW = /[\s.,:;'|!ijlI()[\]]/u;
const BROAD = /[A-Zmw@%&—]/u;

/** In parts of the font size. */
function letterWidth(letter: string): number {
  // The dots at the end are as wide as a letter in the typefaces of Japanese and Chinese
  if (WIDE.test(letter) || letter === '…') return 1;
  if (NARROW.test(letter)) return 0.34;
  return BROAD.test(letter) ? 0.84 : 0.61;
}

const segments = new Intl.Segmenter('en', { granularity: 'grapheme' });
const lettersOf = (text: string): string[] =>
  Array.from(segments.segment(text), ({ segment }) => segment);
const widthOf = (letters: readonly string[]): number =>
  letters.reduce((sum, letter) => sum + letterWidth(letter), 0);

/** Signs that do not begin a line, and those that do not end one. */
const AFTER = String.raw`[、。，．・：；？！）」』】〉》〕］｝ー々〜ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮ…]`;
const BEFORE = String.raw`[（「『【〈《〔［｛]`;
/** What stays together on a line: a word with the space after it, or one letter where there are no spaces. */
const PIECES = new RegExp(
  `${BEFORE}*${WIDE.source}${AFTER}*|(?:(?!${WIDE.source})\\S)+\\s*|\\s+`,
  'gu',
);

/** The start of a word at the end, after a space. */
const HALF_WORD = new RegExp(`\\s(?:(?!${WIDE.source})\\S)+$`, 'u');

/** How many lines the text takes in a box that is `width` font sizes wide. */
export function linesOf(text: string, width: number): number {
  let lines = 1;
  let used = 0;
  [...text.matchAll(PIECES)].forEach(([piece]) => {
    // The space at the end of a line takes no room
    const needs = widthOf(lettersOf(piece.trimEnd()));
    if (used > 0 && used + needs > width) {
      lines += 1;
      used = 0;
    }
    // A word that is longer than a line breaks inside
    if (needs > width) lines += Math.ceil(needs / width) - 1;
    used = needs > width ? needs % width : used + widthOf(lettersOf(piece));
  });
  return lines;
}

export type Fitted = { text: string; size: number };

/** A size of the letters in pixels, and how many lines there may be in it. */
export type Step = { size: number; lines: number };

/**
 * The text in the first of `steps` (from large to small) that it fits, in a box `width` pixels wide. One
 * that is too long for the last is cut, and ends in `…`.
 */
export function fitText(text: string, width: number, steps: readonly [Step, ...Step[]]): Fitted {
  const all = text.trim().replaceAll(/\s+/gu, ' ');
  const isIn = (shown: string, { size, lines }: Step): boolean =>
    linesOf(shown, width / size) <= lines;
  const step = steps.find((each) => isIn(all, each));
  if (step !== undefined) return { text: all, size: step.size };
  const last = steps.at(-1) ?? steps[0];
  const letters = lettersOf(all);
  const cut = (length: number): string => {
    const shown = letters.slice(0, length).join('');
    // Not in the middle of a word, unless it is the only one
    const whole = /^\S/u.test(letters[length] ?? ' ') ? shown.replace(HALF_WORD, '') : shown;
    return `${whole.trimEnd()}…`;
  };
  let [fits, tooLong] = [0, letters.length];
  // oxlint-disable-next-line no-restricted-syntax -- halves the range each time: every try measures the text
  while (tooLong - fits > 1) {
    const middle = Math.floor((fits + tooLong) / 2);
    if (isIn(cut(middle), last)) fits = middle;
    else tooLong = middle;
  }
  return { text: cut(fits), size: last.size };
}
