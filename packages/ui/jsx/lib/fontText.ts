/** Which characters of a font to show: in a sample, by their script, and those a reader looks for. */

/** In this order in the list. `Zyyy` and `Zinh`, what many scripts share, count as symbols. */
const SCRIPTS =
  'Latn Grek Cyrl Hira Kana Hani Hang Bopo Arab Hebr Thai Deva Beng Taml Telu Knda Mlym Gujr Guru Sinh Laoo Khmr Mymr Tibt Geor Armn Ethi'.split(
    ' ',
  );
const isIn = (script: string): RegExp => new RegExp(`^\\p{Script=${script}}`, 'u');

export type FontGroup = {
  /** The code of a script (`Latn`), `symbols` or `other`. */
  id: string;
  characters: readonly number[];
};

/** The characters by their script. */
export function groupCharacters(characters: readonly number[]): FontGroup[] {
  const groups: { id: string; test: RegExp; characters: number[] }[] = [
    ...SCRIPTS.map((id) => ({ id, test: isIn(id), characters: [] })),
    { id: 'symbols', test: /^[\p{Script=Zyyy}\p{Script=Zinh}]/u, characters: [] },
    { id: 'other', test: /^/u, characters: [] },
  ];
  let last: (typeof groups)[number] | undefined;
  // oxlint-disable-next-line no-restricted-syntax -- runs for every character of the font, up to tens of thousands
  for (const code of characters) {
    const text = String.fromCodePoint(code);
    // Most are of the same script as the one before
    if (last === undefined || last.id === 'other' || !last.test.test(text))
      last = groups.find(({ test }) => test.test(text));
    last?.characters.push(code);
  }
  return groups.filter((group) => group.characters.length > 0);
}

/** The name of a script in a language, or its code where the browser has none. */
export function scriptName(id: string, locale: string): string {
  try {
    return new Intl.DisplayNames([locale], { type: 'script' }).of(id) ?? id;
  } catch {
    return id;
  }
}

/** `U+0041` */
export const codeOf = (character: number): string =>
  `U+${character.toString(16).toUpperCase().padStart(4, '0')}`;

/** A mark that sits on a letter gets a ring to sit on. */
export function drawnOf(character: number): string {
  const text = String.fromCodePoint(character);
  return /^\p{M}/u.test(text) ? `\u25CC${text}` : text;
}

const codesIn = (text: string): number[] => [
  ...new Set(Array.from(text, (character) => character.codePointAt(0) ?? 0)),
];

/** The characters a reader looks for: by the code (`U+3042`, `u+41`), or as they are. */
export function findCharacters(query: string, characters: readonly number[]): number[] {
  const hex = /^\s*(?:u\+|0x|\\u)(?<code>[\da-f]{1,6})\s*$/iu.exec(query)?.groups?.['code'];
  const wanted = new Set(hex === undefined ? codesIn(query.trim()) : [Number.parseInt(hex, 16)]);
  return characters.filter((code) => wanted.has(code));
}

/** Seen, unlike a space or a line end, so that it matters whether the font has it. */
export const isSeen = (code: number): boolean =>
  !/^[\s\p{Default_Ignorable_Code_Point}\p{Cc}]/u.test(String.fromCodePoint(code));

/** What the text has and the font has not. */
export const lacking = (text: string, characters: ReadonlySet<number>): string[] =>
  codesIn(text)
    .filter((code) => isSeen(code) && !characters.has(code))
    .map((code) => String.fromCodePoint(code));

/** So many characters stand in for a sentence in a font that has only signs. */
const FEW = 40;

/**
 * The text to begin with: the first of these the font has all of. A font of signs or of another script
 * shows its own first characters.
 */
export function sampleFor(texts: readonly string[], characters: readonly number[]): string {
  const [first = ''] = texts;
  if (characters.length === 0) return first;
  const all = new Set(characters);
  return (
    texts.find((text) => lacking(text, all).length === 0) ??
    String.fromCodePoint(...characters.filter(isSeen).slice(0, FEW))
  );
}
