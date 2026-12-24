/**
 * What the calculator shows and which key of the keyboard is which of its keys. The sums are in
 * ./calc.ts. Here a number only gets the point, the minus sign, the digits and the grouping of a language.
 */
import { shownText, type CalcKey, type CalcOperator, type CalcState } from './calc';
import { round, SHOWN, toText } from './decimal';

/** The signs on the keys and in the line above the number. */
export const OPERATOR_SIGNS: Record<CalcOperator, string> = {
  add: '+',
  subtract: '−',
  multiply: '×',
  divide: '÷',
};

const KEYS: Record<string, CalcKey> = {
  '0': '0',
  '1': '1',
  '2': '2',
  '3': '3',
  '4': '4',
  '5': '5',
  '6': '6',
  '7': '7',
  '8': '8',
  '9': '9',
  '+': 'add',
  '-': 'subtract',
  '−': 'subtract',
  '*': 'multiply',
  x: 'multiply',
  X: 'multiply',
  '×': 'multiply',
  '/': 'divide',
  '÷': 'divide',
  '.': 'point',
  ',': 'point',
  '=': 'equals',
  Enter: 'equals',
  '%': 'percent',
  Backspace: 'erase',
  Delete: 'clear',
  Escape: 'clear',
  c: 'clear',
  C: 'clear',
  F9: 'negate',
};

/** The key of the calculator for `event.key`, or undefined for a key that is not one of its own. */
export const keyOf = (key: string): CalcKey | undefined =>
  Object.hasOwn(KEYS, key) ? KEYS[key] : undefined;

/**
 * A number as `shownText` gives it (`-1234.50`, `12.`), written for a language: `-1,234.50` in
 * English, `-1.234,50` in German. What was typed stays as it was typed, zeros at the end too.
 */
export function formatNumber(text: string, locale: string | undefined): string {
  const plain = new Intl.NumberFormat(locale, { useGrouping: false });
  const parts = new Intl.NumberFormat(locale).formatToParts(-1.5);
  const sign = parts.find((part) => part.type === 'minusSign')?.value ?? '-';
  const point = parts.find((part) => part.type === 'decimal')?.value ?? '.';
  const negative = text.startsWith('-');
  const [whole = '0', part] = (negative ? text.slice(1) : text).split('.');
  const digits = (part ?? '')
    .split('')
    .map((digit) => plain.format(Number(digit)))
    .join('');
  const grouped = new Intl.NumberFormat(locale).format(BigInt(whole));
  return `${negative ? sign : ''}${grouped}${part === undefined ? '' : point}${digits}`;
}

/** The number in the display, for a language. Empty while an error stands there instead. */
export const shownNumber = (state: CalcState, locale: string | undefined): string =>
  state.error === undefined ? formatNumber(shownText(state), locale) : '';

/** The line above the number: what waits for its right side, as `12 +`. Empty when nothing waits. */
export function waiting(state: CalcState, locale: string | undefined): string {
  if (state.stored === undefined || state.operator === undefined) return '';
  return `${formatNumber(toText(round(state.stored, SHOWN)), locale)} ${OPERATOR_SIGNS[state.operator]}`;
}
