/**
 * Decimal numbers for the calculator: whole numbers of any size (`bigint`) with a place for the point,
 * so that `0.1 + 0.2` is `0.3` and not what binary fractions make of it. Plus, minus and times are
 * exact. A division is cut to `INTERNAL` digits, more than are ever shown.
 */

/** `digits / 10 ** scale`. Kept without zeros at the end, and `scale` is never below 0. */
export type Decimal = { digits: bigint; scale: number };

/** How many digits a result keeps, and how many of them a calculator shows. */
export const INTERNAL = 30;
export const SHOWN = 12;

export const ZERO: Decimal = { digits: 0n, scale: 0 };

const pow10 = (n: number): bigint => 10n ** BigInt(n);
const abs = (n: bigint): bigint => (n < 0n ? -n : n);
const lengthOf = (n: bigint): number => abs(n).toString().length;

function make(digits: bigint, scale: number): Decimal {
  if (digits === 0n) return ZERO;
  if (scale < 0) return { digits: digits * pow10(-scale), scale: 0 };
  let [d, s] = [digits, scale];
  // oxlint-disable-next-line no-restricted-syntax -- takes off one zero at a time while there are any
  while (s > 0 && d % 10n === 0n) [d, s] = [d / 10n, s - 1];
  return { digits: d, scale: s };
}

/** Reads `-12.50`, `7` or `3.`. Undefined for anything else: no exponents, no spaces, no commas. */
export function parse(text: string): Decimal | undefined {
  const found = /^(?<sign>-?)(?<whole>\d+)(?:\.(?<part>\d*))?$/u.exec(text)?.groups;
  if (found === undefined) return undefined;
  const { sign = '', whole = '', part = '' } = found;
  return make(BigInt(`${sign}${whole}${part}`), part.length);
}

/** Without an exponent, and with a `0` before the point: `-0.05`. */
export function toText({ digits, scale }: Decimal): string {
  const all = abs(digits)
    .toString()
    .padStart(scale + 1, '0');
  const whole = all.slice(0, all.length - scale);
  return `${digits < 0n ? '-' : ''}${whole}${scale === 0 ? '' : `.${all.slice(-scale)}`}`;
}

/** Cut to that many digits, counted from the first one that is not 0. A half goes away from zero. */
export function round(value: Decimal, significant: number): Decimal {
  const drop = lengthOf(value.digits) - significant;
  if (drop <= 0) return value;
  const size = pow10(drop);
  const whole = abs(value.digits) / size;
  const up = (abs(value.digits) % size) * 2n >= size ? 1n : 0n;
  return make((value.digits < 0n ? -1n : 1n) * (whole + up), value.scale - drop);
}

/** What stands in the display: `SHOWN` digits, and no more than that many places after the point. */
export function toShow(value: Decimal): Decimal {
  const cut = round(value, SHOWN);
  const over = cut.scale - SHOWN;
  // Every digit is past the last place when there are fewer of them than are cut
  return over > lengthOf(cut.digits) ? ZERO : round(cut, lengthOf(cut.digits) - Math.max(0, over));
}

export const negate = (a: Decimal): Decimal => ({ digits: -a.digits, scale: a.scale });

export function add(a: Decimal, b: Decimal): Decimal {
  const scale = Math.max(a.scale, b.scale);
  return make(a.digits * pow10(scale - a.scale) + b.digits * pow10(scale - b.scale), scale);
}

export const subtract = (a: Decimal, b: Decimal): Decimal => add(a, negate(b));

export const multiply = (a: Decimal, b: Decimal): Decimal =>
  make(a.digits * b.digits, a.scale + b.scale);

/** `a / b` to `INTERNAL` digits. Undefined when `b` is zero. */
export function divide(a: Decimal, b: Decimal): Decimal | undefined {
  if (b.digits === 0n) return undefined;
  // Enough places for one digit more than is kept: `round` then decides the last one
  const more = Math.max(0, INTERNAL + 1 + lengthOf(b.digits) - lengthOf(a.digits));
  return round(make((a.digits * pow10(more)) / b.digits, a.scale - b.scale + more), INTERNAL);
}

/** How many digits stand before the point: 1 for anything below 10, also for `0.05`. */
export const wholeDigits = (value: Decimal): number =>
  Math.max(1, lengthOf(value.digits) - value.scale);
