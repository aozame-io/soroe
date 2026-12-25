/**
 * Finding a text in the text of a page. Capitals and small letters are the same, a full-width letter or
 * digit is its ordinary one, and any white space, the end of a line too, is a space. Inside Japanese,
 * Chinese or Korean the end of a line is nothing: the sentence goes on.
 *
 * Folding keeps the length: what is found at a place in the folded text is at the same place in the
 * text itself, which is how the found words are marked on the page.
 */
const FULL_WIDTH_FIRST = 0xff_01;
const FULL_WIDTH_LAST = 0xff_5e;
const FULL_WIDTH_SHIFT = 0xfe_e0;

function foldUnit(unit: string): string {
  const code = unit.codePointAt(0) ?? 0;
  const plain =
    code >= FULL_WIDTH_FIRST && code <= FULL_WIDTH_LAST
      ? String.fromCodePoint(code - FULL_WIDTH_SHIFT)
      : unit;
  if (/\s/u.test(plain)) return ' ';
  const lower = plain.toLowerCase();
  // A few letters get longer in small (İ): they stay as they are, so that places stay places
  return lower.length === 1 ? lower : plain;
}

/** The text as it is compared: as long as the text itself, unit for unit. */
export function fold(text: string): string {
  let folded = '';
  // oxlint-disable-next-line no-restricted-syntax -- runs for every letter of the file
  for (let index = 0; index < text.length; index += 1) folded += foldUnit(text.charAt(index));
  return folded;
}

/** From here on a script is written without spaces between words: kana, Chinese characters, Hangul. */
const WIDE_FIRST = 0x2e_80;

const isWide = (unit: string): boolean => (unit.codePointAt(0) ?? 0) >= WIDE_FIRST;

/**
 * The folded text without the line ends inside Japanese, Chinese or Korean, where a sentence goes on in
 * the next line without a space. `at` says where each unit is in the text itself.
 */
function joined(text: string): { hay: string; at: number[] } {
  const folded = fold(text);
  const at: number[] = [];
  let hay = '';
  // oxlint-disable-next-line no-restricted-syntax -- runs for every letter of the file
  for (let index = 0; index < text.length; index += 1) {
    const inside = isWide(text.charAt(index - 1)) && isWide(text.charAt(index + 1));
    if (text.charAt(index) !== '\n' || !inside) {
      hay += folded.charAt(index);
      at.push(index);
    }
  }
  return { hay, at };
}

/**
 * Where the query is in the text: for each place, where it starts and where it ends (the first unit
 * after it), from the first place on. What is found does not overlap.
 */
export function findAll(text: string, query: string): [start: number, end: number][] {
  const [{ hay, at }, needle] = [joined(text), fold(query)];
  if (needle.trim() === '') return [];
  const found: [number, number][] = [];
  let from = hay.indexOf(needle);
  // oxlint-disable-next-line no-restricted-syntax -- looks for the next place after the end of this one
  while (from !== -1) {
    const [start, last] = [at[from], at[from + needle.length - 1]];
    if (start !== undefined && last !== undefined) found.push([start, last + 1]);
    from = hay.indexOf(needle, from + needle.length);
  }
  return found;
}
