/** Reads a number format of Excel (`#,##0.00;[Red]-0.0%`, `yyyy"年"m"月"`) into its pieces. */
import { hexColor, OLD } from './colors';

type DateField = 'y' | 'm' | 'd' | 'h' | 'minute' | 's' | 'g' | 'e' | 'aaa';

export type FormatToken =
  | { type: 'literal'; text: string }
  /** `0`, `#` and `?`: a place for a digit. */
  | { type: 'digit'; pad: '0' | '#' | '?' }
  | { type: 'point' }
  | { type: 'comma' }
  | { type: 'percent' }
  | { type: 'slash' }
  /** `E+00`. */
  | { type: 'exponent'; plus: boolean }
  | { type: 'general' }
  /** `@`: the text itself. */
  | { type: 'text' }
  | { type: 'date'; field: DateField; length: number }
  /** `[h]`: all the hours, past 24. */
  | { type: 'elapsed'; field: 'h' | 'minute' | 's'; length: number }
  /** `.00` behind the seconds. */
  | { type: 'fraction'; length: number }
  | { type: 'noon'; short: boolean };

export type FormatSection = {
  tokens: FormatToken[];
  isDate: boolean;
  color?: string;
  when?: { sign: string; than: number };
  /** The language the format asks for, by its number at Microsoft: 0x411 is Japanese. */
  language?: string;
};

const COLORS: Readonly<Record<string, string>> = {
  black: '#000000',
  blue: '#0000ff',
  cyan: '#00ffff',
  green: '#00ff00',
  magenta: '#ff00ff',
  red: '#ff0000',
  white: '#ffffff',
  yellow: '#ffff00',
};

const LANGUAGES: Readonly<Record<string, string>> = {
  404: 'zh-Hant',
  407: 'de',
  409: 'en',
  '40a': 'es',
  '40c': 'fr',
  410: 'it',
  411: 'ja',
  412: 'ko',
  804: 'zh-Hans',
  809: 'en',
};

/** What stands in brackets: a color, a condition, a currency with a language, or elapsed time. */
function bracket(inner: string, section: FormatSection): void {
  const elapsed = /^(h+|m+|s+)$/iu.exec(inner)?.[1]?.toLowerCase();
  if (elapsed !== undefined) {
    const field = elapsed.startsWith('m') ? 'minute' : elapsed.startsWith('h') ? 'h' : 's';
    section.tokens.push({ type: 'elapsed', field, length: elapsed.length });
    section.isDate = true;
    return;
  }
  const [, sign, than] = /^(<=|>=|<>|<|>|=)(-?[\d.]+)$/u.exec(inner) ?? [];
  if (sign !== undefined) {
    section.when = { sign, than: Number(than) };
    return;
  }
  if (inner.startsWith('$')) {
    const [money = '', language = ''] = inner.slice(1).split('-');
    if (money !== '') section.tokens.push({ type: 'literal', text: money });
    // Before the language there can be the number of a calendar and of a kind of digits
    const known = LANGUAGES[language.slice(-3).toLowerCase()];
    if (known !== undefined) section.language = known;
    return;
  }
  const [, old] = /^color\s?(\d{1,2})$/iu.exec(inner) ?? [];
  // `[Color9]` is the ninth of the 56 that Excel had before it knew themes
  const color = old === undefined ? COLORS[inner.toLowerCase()] : hexColor(OLD[Number(old) - 1]);
  if (color !== undefined) section.color = color;
}

const FIELDS: Readonly<Record<string, DateField>> = {
  y: 'y',
  m: 'm',
  d: 'd',
  h: 'h',
  s: 's',
  g: 'g',
  e: 'e',
  a: 'aaa',
};

/** `m` is minutes behind hours and before seconds, and a month everywhere else. */
function settleMinutes(section: FormatSection): void {
  const times = section.tokens.filter((token) => token.type === 'date' || token.type === 'elapsed');
  times.forEach((token, at) => {
    if (token.type !== 'date' || token.field !== 'm' || token.length > 2) return;
    if (times[at - 1]?.field === 'h' || times[at + 1]?.field === 's') token.field = 'minute';
  });
}

/** The next piece of the code from `at`, put into the section. Returns where the one after it begins. */
function readToken(code: string, at: number, section: FormatSection): number {
  const { tokens } = section;
  const rest = code.slice(at, at + 300);
  const [char = ''] = rest;
  const literal = (text: string, length: number): number => {
    tokens.push({ type: 'literal', text });
    return at + length;
  };
  if (char === '"') {
    const end = code.indexOf('"', at + 1);
    const until = end === -1 ? code.length : end;
    return literal(code.slice(at + 1, until), until - at + 1);
  }
  if (char === '\\') return literal(rest[1] ?? '', 2);
  // `_x` is a gap as wide as x, and `*x` fills the cell with x: a space, and nothing
  if (char === '_') return literal(' ', 2);
  if (char === '*') return at + 2;
  if (char === '[') {
    const end = code.indexOf(']', at);
    if (end === -1) return code.length;
    bracket(code.slice(at + 1, end), section);
    return end + 1;
  }
  const general = /^general/iu.exec(rest);
  if (general !== null) {
    tokens.push({ type: 'general' });
    return at + 7;
  }
  const noon = /^(am\/pm|a\/p)/iu.exec(rest)?.[0];
  if (noon !== undefined) {
    tokens.push({ type: 'noon', short: noon.length === 3 });
    section.isDate = true;
    return at + noon.length;
  }
  const exponent = /^e([+-])/iu.exec(rest);
  if (exponent !== null) {
    tokens.push({ type: 'exponent', plus: exponent[1] === '+' });
    return at + 2;
  }
  const part = /^\.0+/u.exec(rest)?.[0];
  const before = tokens.findLast(({ type }) => type !== 'literal');
  if (
    part !== undefined &&
    (before?.type === 'date' || before?.type === 'elapsed') &&
    before.field === 's'
  ) {
    tokens.push({ type: 'fraction', length: part.length - 1 });
    return at + part.length;
  }
  const letter = char.toLowerCase();
  const field = FIELDS[letter];
  if (field !== undefined) {
    let length = 1;
    // oxlint-disable-next-line no-restricted-syntax -- counts the same letter up to the first other one
    while (rest[length]?.toLowerCase() === letter) length += 1;
    // A single `a` is no field
    if (field === 'aaa' && length < 3) return literal(rest.slice(0, length), length);
    tokens.push({ type: 'date', field, length });
    section.isDate = true;
    return at + length;
  }
  if (char === '0' || char === '#' || char === '?') tokens.push({ type: 'digit', pad: char });
  else if (char === '.') tokens.push({ type: 'point' });
  else if (char === ',') tokens.push({ type: 'comma' });
  else if (char === '%') tokens.push({ type: 'percent' });
  else if (char === '/') tokens.push({ type: 'slash' });
  else if (char === '@') tokens.push({ type: 'text' });
  else return literal(char, 1);
  return at + 1;
}

/** Excel takes no longer format than 255 characters. */
const LONGEST = 1000;

const start = (): FormatSection => ({ tokens: [], isDate: false });
const sections = new Map<string, FormatSection[]>();

/** The one to four parts of a format, for numbers above, below and at zero, and for text. */
export function sectionsOf(written: string): FormatSection[] {
  const code = written.slice(0, LONGEST);
  const known = sections.get(code);
  if (known !== undefined) return known;
  const found = [start()];
  let at = 0;
  // oxlint-disable-next-line no-restricted-syntax -- how long a token is comes out of reading it
  while (at < code.length) {
    if (code[at] === ';') {
      found.push(start());
      at += 1;
    } else at = readToken(code, at, found.at(-1) ?? start());
  }
  found.forEach((section) => {
    settleMinutes(section);
  });
  // A file names a few dozen formats. One that names endless ones must not fill the memory
  if (sections.size > 1000) sections.clear();
  sections.set(code, found);
  return found;
}
