/** A value of a cell as Excel shows it, by the number format of the cell. */
import { formatMoment } from './formatDate';
import { formatDigits, general } from './formatNumber';
import { sectionsOf, type FormatSection } from './formatParts';

export type FormatOptions = {
  /** For the names of months and weekdays, where the format names no language. */
  locale: string;
  /** The file counts its days from 1904, as old Macs did. */
  from1904: boolean;
};

export type Formatted = { text: string; color?: string };

/** The formats a file names by a number alone. */
const BUILT_IN: Readonly<Record<number, string>> = {
  1: '0',
  2: '0.00',
  3: '#,##0',
  4: '#,##0.00',
  9: '0%',
  10: '0.00%',
  11: '0.00E+00',
  12: '# ?/?',
  13: '# ??/??',
  15: 'd-mmm-yy',
  16: 'd-mmm',
  17: 'mmm-yy',
  18: 'h:mm AM/PM',
  19: 'h:mm:ss AM/PM',
  20: 'h:mm',
  21: 'h:mm:ss',
  37: '#,##0 ;(#,##0)',
  38: '#,##0 ;[Red](#,##0)',
  39: '#,##0.00;(#,##0.00)',
  40: '#,##0.00;[Red](#,##0.00)',
  45: 'mm:ss',
  46: '[h]:mm:ss',
  47: 'mm:ss.0',
  48: '##0.0E+0',
  49: '@',
};

/** Numbers that mean a day in Japan or in China, and something else in each. */
const ERA = '[$-411]ge.m.d';
const LONG_ERA = '[$-411]ggge"年"m"月"d"日"';
const [YEAR_MONTH, MONTH_DAY] = ['yyyy"年"m"月"', 'm"月"d"日"'];
const SHARED = {
  30: 'm/d/yy',
  31: 'yyyy"年"m"月"d"日"',
  32: 'h"時"mm"分"',
  33: 'h"時"mm"分"ss"秒"',
};
const JAPAN: Readonly<Record<number, string>> = {
  ...SHARED,
  27: ERA,
  28: LONG_ERA,
  29: LONG_ERA,
  34: YEAR_MONTH,
  35: MONTH_DAY,
  36: ERA,
  50: ERA,
  51: LONG_ERA,
  52: YEAR_MONTH,
  53: MONTH_DAY,
  54: LONG_ERA,
  55: YEAR_MONTH,
  56: MONTH_DAY,
  57: ERA,
  58: LONG_ERA,
};
const CHINA: Readonly<Record<number, string>> = {
  ...SHARED,
  27: YEAR_MONTH,
  28: MONTH_DAY,
  29: MONTH_DAY,
  32: 'h"时"mm"分"',
  33: 'h"时"mm"分"ss"秒"',
  34: 'h"时"mm"分"',
  35: 'h"时"mm"分"ss"秒"',
  36: YEAR_MONTH,
  50: YEAR_MONTH,
  51: MONTH_DAY,
  52: YEAR_MONTH,
  53: MONTH_DAY,
  54: MONTH_DAY,
  55: YEAR_MONTH,
  56: MONTH_DAY,
  57: YEAR_MONTH,
  58: MONTH_DAY,
};

const shortDays = new Map<string, string>();

/** A day as the language writes it short, such as `m/d/yyyy`: what format 14 means. */
function shortDay(locale: string): string {
  let code = shortDays.get(locale);
  if (code === undefined) {
    const fields: Readonly<Record<string, string>> = { year: 'yyyy', month: 'm', day: 'd' };
    code = new Intl.DateTimeFormat(locale, { timeZone: 'UTC' })
      .formatToParts(new Date(0))
      .map(({ type, value }) => fields[type] ?? `"${value}"`)
      .join('');
    shortDays.set(locale, code);
  }
  return code;
}

/** The format of a number from the file, where the file does not write it out. */
export function builtIn(id: number, locale: string): string {
  if (id === 14) return shortDay(locale);
  if (id === 22) return `${shortDay(locale)} h:mm`;
  return BUILT_IN[id] ?? (locale.startsWith('zh') ? CHINA : JAPAN)[id] ?? 'General';
}

const holds = (value: number, { sign, than }: NonNullable<FormatSection['when']>): boolean =>
  ({
    '<': value < than,
    '<=': value <= than,
    '>': value > than,
    '>=': value >= than,
    '=': value === than,
    '<>': value !== than,
  })[sign] ?? false;

/** The section for a number, and whether that section shows the minus of the number itself. */
function pick(
  sections: readonly FormatSection[],
  value: number,
): [FormatSection | undefined, boolean] {
  const numbers = sections.slice(0, 3);
  if (numbers.some(({ when }) => when !== undefined)) {
    const at = numbers.findIndex(({ when }) => when === undefined || holds(value, when));
    const found = numbers[at];
    // A section for what is below something at or under zero has a sign of its own
    const below =
      found?.when !== undefined && found.when.sign.startsWith('<') && found.when.than <= 0;
    return [found, value < 0 && !below];
  }
  const [first, second, third] = numbers;
  if (value < 0 && second !== undefined) return [second, false];
  if (value === 0 && third !== undefined) return [third, false];
  return [first, value < 0];
}

export function formatNumber(value: number, code: string, options: FormatOptions): Formatted {
  const [section, signed] = pick(sectionsOf(code), value);
  // Excel fills the cell with `#` when no section is for the number. The number says more
  if (section === undefined) return { text: general(value) };
  const text = section.isDate
    ? formatMoment(section, value, options)
    : `${signed ? '-' : ''}${formatDigits(section.tokens, Math.abs(value))}`;
  return {
    text: (text ?? general(value)).trim(),
    ...(section.color === undefined ? {} : { color: section.color }),
  };
}

export function formatText(text: string, code: string): Formatted {
  const sections = sectionsOf(code);
  const own = sections.find(({ tokens }) => tokens.some(({ type }) => type === 'text'));
  const section = sections[3] ?? own;
  if (section === undefined) return { text };
  return {
    text: section.tokens
      .map((token) => (token.type === 'text' ? text : token.type === 'literal' ? token.text : ''))
      .join(''),
    ...(section.color === undefined ? {} : { color: section.color }),
  };
}
