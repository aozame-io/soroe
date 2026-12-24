/** Numbers, days and texts as Excel shows them. */
import { describe, expect, test } from 'bun:test';

import { general } from '../src/formatNumber';
import { builtIn, formatNumber, formatText } from '../src/formats';

const shown = (value: number, code: string, locale = 'en', from1904 = false): string =>
  formatNumber(value, code, { locale, from1904 }).text;

describe('numbers', () => {
  test.each([
    [1234.5, '#,##0.00', '1,234.50'],
    [1.005, '0.00', '1.01'],
    [0.999, '0.0', '1.0'],
    [0.285, '0%', '29%'],
    [0.285, '0.0%', '28.5%'],
    [-5, '0;(0)', '(5)'],
    [-5, '0', '-5'],
    [0, '0;-0;"-"', '-'],
    [1_234_567, '#,##0,', '1,235'],
    [5, '000', '005'],
    [1, '00,000', '00,001'],
    [9_012_345_678, '000-0000-0000', '090-1234-5678'],
    [0.5, '#.##', '.5'],
    [0, '#', ''],
    [0, '0.0#', '0.0'],
    [1.5, '0.0##', '1.5'],
    [2, '0.0?"m"', '2.0\u2007m'],
    [-1234, '"¥"#,##0;[Red]"¥"-#,##0', '¥-1,234'],
    [1234, '_("$"* #,##0.00_)', '$1,234.00'],
    [1e15, '0', '1000000000000000'],
    [0.0001, '0', '0'],
    [45, 'General"kg"', '45kg'],
    [3, String.raw`0\x`, '3x'],
    [3, '[$€-407] 0', '€ 3'],
    [3, '0 "open', '3 open'],
  ])('%p as %p', (value, code, text) => {
    expect(shown(value, code)).toBe(text);
  });

  test.each([
    [12_345, '0.00E+00', '1.23E+04'],
    [1.2e-4, '0.0E+00', '1.2E-04'],
    [9.99, '0.0E+0', '1.0E+1'],
    [12_345, '##0.0E+0', '12.3E+3'],
    [0, '0.0E-0', '0.0E0'],
    [1.25, '# ?/?', '1 1/4'],
    [0.75, '?/8', '6/8'],
    [2, '# ?/?', '2'],
    [0.999, '# ?/?', '1'],
    [2.618, '# ??/??', '2 55/89'],
  ])('exponents and fractions: %p as %p', (value, code, text) => {
    expect(shown(value, code)).toBe(text);
  });

  test('a number without a format has as many digits as fit in eleven characters', () => {
    const numbers = [1 / 3, 0.1 + 0.2, 12_345.75, 123_456_789_012, 1e-5, 1e-10, -2.5];
    expect(numbers.map(general)).toEqual([
      '0.333333333',
      '0.3',
      '12345.75',
      '1.23457E+11',
      '0.00001',
      '1E-10',
      '-2.5',
    ]);
  });

  test('a condition chooses the section, and a section can have a color', () => {
    const code = '[>=100]"big";[<0]"below" 0;"small"';
    expect([150, 50, -3].map((value) => shown(value, code))).toEqual(['big', 'small', 'below 3']);
    expect(shown(5, '[>10]0;[>20]0')).toBe('5');
    expect(shown(-5, '[<>1]0;0')).toBe('-5');
    const options = { locale: 'en', from1904: false };
    expect(formatNumber(-1, '0;[Red]-0', options)).toEqual({ text: '-1', color: '#ff0000' });
    expect(formatNumber(-1, '0;[Color9]-0', options)).toEqual({ text: '-1', color: '#800000' });
    expect(formatNumber(-1, '0;[Color99]-0', options)).toEqual({ text: '-1' });
    expect(formatNumber(1, '[Color 5]0', options)).toEqual({ text: '1', color: '#0000ff' });
  });
});

describe('days and times', () => {
  // December 24, 2026
  const day = 46_380;
  test.each([
    [day, 'yyyy/m/d', '2026/12/24'],
    [day, 'yyyy0%', '2026'],
    [day, 'dddd, mmmm d', 'Thursday, December 24'],
    [day, 'ddd d-mmm-yy', 'Thu 24-Dec-26'],
    [day, 'mmmmm', 'D'],
    [day, '[$-411]ggge"年"m"月"d"日"(aaa)', '令和8年12月24日(木)'],
    [day, 'ge.mm.dd aaaa', 'R8.12.24 木曜日'],
    [day, 'gge', '令8'],
    [32_516, 'ggge', '平成1'],
    [32_515, 'ggge', '昭和64'],
    [1, 'ggge', '明治33'],
    [day + 0.4375, 'h:mm AM/PM', '10:30 AM'],
    [day + 0.5, 'h A/P', '12 P'],
    [day + 0.75, 'yyyy-mm-dd hh:mm', '2026-12-24 18:00'],
    [1.5, '[h]:mm', '36:00'],
    [0.5, '[mm]:ss', '720:00'],
    [0.52, 'mm:ss.0', '28:48.0'],
    [1.25 / 86_400, 's.00', '1.25'],
    [59.9999 / 86_400, 'h:mm:ss', '0:01:00'],
    // Excel believes in a February 29, 1900
    [59, 'yyyy-mm-dd ddd', '1900-02-28 Tue'],
    [60, 'yyyy-mm-dd ddd', '1900-02-29 Wed'],
    [61, 'yyyy-mm-dd ddd', '1900-03-01 Thu'],
    [0, 'yyyy-mm-dd', '1900-01-00'],
    [day, 'd,m a.', '24,12 a.'],
    // No day of Excel's: the number itself
    [-1, 'yyyy-mm-dd', '-1'],
    [1e10, 'yyyy-mm-dd', '10000000000'],
  ])('%p as %p', (value, code, text) => {
    expect(shown(value, code)).toBe(text);
  });

  test('names follow the language of the format, or else that of the reader', () => {
    expect(shown(day, 'mmm ddd', 'ja')).toBe('12月 木');
    expect(shown(day, '[$-409]mmm', 'ja')).toBe('Dec');
  });

  test('files of old Macs count from 1904', () => {
    expect(shown(0, 'yyyy-mm-dd', 'en', true)).toBe('1904-01-01');
    expect(shown(1.5, '[h]', 'en', true)).toBe('36');
  });

  test('a format known by its number is that of the reader’s country', () => {
    const today = (id: number, locale: string): string => shown(day, builtIn(id, locale), locale);
    expect(['en-US', 'ja', 'de'].map((locale) => today(14, locale))).toEqual([
      '12/24/2026',
      '2026/12/24',
      '24.12.2026',
    ]);
    expect(today(22, 'ja')).toBe('2026/12/24 0:00');
    expect([today(27, 'ja'), today(27, 'zh-CN'), today(31, 'en')]).toEqual([
      'R8.12.24',
      '2026年12月',
      '2026年12月24日',
    ]);
    expect([builtIn(3, 'en'), builtIn(999, 'en')]).toEqual(['#,##0', 'General']);
  });
});

test('a text goes through the section for texts', () => {
  expect(formatText('a', 'General')).toEqual({ text: 'a' });
  expect(formatText('a', '0;0;0;[Blue]"<"@">"')).toEqual({ text: '<a>', color: '#0000ff' });
  expect(formatText('a', '@" kg"')).toEqual({ text: 'a kg' });
});
