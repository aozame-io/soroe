/**
 * Finding a text in the text of a page. Capitals and small letters are the same, a full-width letter or
 * digit is its ordinary one, and any white space, the end of a line too, is a space.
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
  for (let index = 0; index < text.length; index += 1) folded += foldUnit(text.charAt(index));
  return folded;
}

/** Where the query starts in the text, from the first place on; what is found does not overlap. */
export function findAll(text: string, query: string): number[] {
  const [hay, needle] = [fold(text), fold(query)];
  if (needle.trim() === '') return [];
  const starts: number[] = [];
  let at = hay.indexOf(needle);
  while (at !== -1) {
    starts.push(at);
    at = hay.indexOf(needle, at + needle.length);
  }
  return starts;
}
