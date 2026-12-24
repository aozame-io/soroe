/** From a value to the bars of a barcode, for each kind. A bar is a `1`, a gap a `0`, one for each unit of width. */
import { code128Widths } from './barcode128';

/** The kinds that can be made, by the names that the browser's `BarcodeDetector` has for them. */
export type BarcodeKind = 'code_128' | 'ean_13' | 'ean_8' | 'upc_a' | 'code_39' | 'itf' | 'codabar';

/**
 * Why there is no code. `empty`: there is no value. `characters`: the kind does not have one of them.
 * `length`: it takes another number of digits. `checkDigit`: the last digit does not follow from the
 * others, so one of them is wrong. `tooLong`: it does not fit into one code.
 */
export type NoCodeReason = 'empty' | 'characters' | 'length' | 'checkDigit' | 'tooLong';

/** Longer ones are wider than any reader sees at once. */
const LONGEST = 80;

/** How many digits a product has, with the last one, which checks the others. */
const PRODUCT = { ean_13: 13, ean_8: 8, upc_a: 12 } as const;
type ProductKind = keyof typeof PRODUCT;
const isProduct = (kind: BarcodeKind): kind is ProductKind => kind in PRODUCT;

const CHARACTERS: Record<BarcodeKind, RegExp> = {
  // oxlint-disable-next-line eslint/no-control-regex -- Code 128 holds control characters too
  code_128: /^[\0-\u007F]+$/u,
  ean_13: /^\d+$/u,
  ean_8: /^\d+$/u,
  upc_a: /^\d+$/u,
  code_39: /^[\dA-Z\-. $/+%]+$/u,
  itf: /^\d+$/u,
  // The letters that start and end it come both or not at all
  codabar: /^(?:[\d\-$:/.+]+|[A-D][\d\-$:/.+]+[A-D])$/u,
};

/** The digit that makes the sum a multiple of ten, when every second digit counts three times. */
function checkDigitOf(digits: string): string {
  const sum = Array.from(digits, Number).reduce(
    (total, digit, i) => total + digit * ((digits.length - i) % 2 === 1 ? 3 : 1),
    0,
  );
  return String((10 - (sum % 10)) % 10);
}

/** Why the kind cannot hold the value. `undefined` when it can. */
export function barcodeError(value: string, kind: BarcodeKind): NoCodeReason | undefined {
  if (value === '') return 'empty';
  if (!CHARACTERS[kind].test(value)) return 'characters';
  if (isProduct(kind)) {
    const length = PRODUCT[kind];
    if (value.length === length - 1) return undefined;
    if (value.length !== length) return 'length';
    return checkDigitOf(value.slice(0, -1)) === value.at(-1) ? undefined : 'checkDigit';
  }
  if (value.length > LONGEST) return 'tooLong';
  return kind === 'itf' && value.length % 2 === 1 ? 'length' : undefined;
}

/** What the code holds: the value, with the check digit of a product where it was left out. */
export const fullValue = (value: string, kind: BarcodeKind): string =>
  isProduct(kind) && value.length < PRODUCT[kind] ? value + checkDigitOf(value) : value;

/** `212` → `11011`: a bar, a gap, a bar… */
const fromWidths = (widths: Iterable<string>): string =>
  Array.from(widths, (width, i) => (i % 2 === 0 ? '1' : '0').repeat(Number(width))).join('');

/** Wide lines are three times as wide as narrow ones: the easiest to read of what is allowed. */
const fromWide = (wide: number, lines: number): string =>
  fromWidths(Array.from({ length: lines }, (_, i) => ((wide >> (lines - 1 - i)) & 1 ? '3' : '1')));

const LETTERS_39 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%*';
/** Which of the nine lines of each character are wide. */
const WIDE_39 = [
  0x0_34, 0x1_21, 0x0_61, 0x1_60, 0x0_31, 0x1_30, 0x0_70, 0x0_25, 0x1_24, 0x0_64, 0x1_09, 0x0_49,
  0x1_48, 0x0_19, 0x1_18, 0x0_58, 0x0_0d, 0x1_0c, 0x0_4c, 0x0_1c, 0x1_03, 0x0_43, 0x1_42, 0x0_13,
  0x1_12, 0x0_52, 0x0_07, 0x1_06, 0x0_46, 0x0_16, 0x1_81, 0x0_c1, 0x1_c0, 0x0_91, 0x1_90, 0x0_d0,
  0x0_85, 0x1_84, 0x0_c4, 0x0_a8, 0x0_a2, 0x0_8a, 0x0_2a, 0x0_94,
];
const code39 = (value: string): string =>
  Array.from(`*${value}*`, (letter) => fromWide(WIDE_39[LETTERS_39.indexOf(letter)] ?? 0, 9)).join(
    '0',
  );

const LETTERS_CODABAR = '0123456789-$:/.+ABCD';
/** Which of the seven lines of each character are wide. */
const WIDE_CODABAR = [
  0x03, 0x06, 0x09, 0x60, 0x12, 0x42, 0x21, 0x24, 0x30, 0x48, 0x0c, 0x18, 0x45, 0x51, 0x54, 0x15,
  0x1a, 0x29, 0x0b, 0x0e,
];
const codabar = (value: string): string =>
  Array.from(/^[A-D]/u.test(value) ? value : `A${value}A`, (letter) =>
    fromWide(WIDE_CODABAR[LETTERS_CODABAR.indexOf(letter)] ?? 0, 7),
  ).join('0');

/** The widths of the five lines of each digit. */
const WIDTHS_ITF = '11331 31113 13113 33111 11313 31311 13311 11133 31131 13131'.split(' ');
/** Two digits at a time: the first in the bars, the second in the gaps between them. */
function itf(value: string): string {
  const pairs = Array.from({ length: value.length / 2 }, (_, i) => {
    const [bars = '', gaps = ''] = [value[i * 2], value[i * 2 + 1]].map(
      (digit) => WIDTHS_ITF[Number(digit)],
    );
    return Array.from(bars, (bar, j) => bar + (gaps[j] ?? '')).join('');
  });
  return fromWidths(['1111', ...pairs, '311'].join(''));
}

/** A digit in the left half of a product code, with an odd number of dark units. */
const ODD = '0001101 0011001 0010011 0111101 0100011 0110001 0101111 0111011 0110111 0001011'.split(
  ' ',
);
/** The right half: dark and light the other way around. */
const RIGHT = ODD.map((bits) => Array.from(bits, (bit) => (bit === '1' ? '0' : '1')).join(''));
/** The left half with an even number: the right one backwards. */
const EVEN = RIGHT.map((bits) => Array.from(bits, (_, i) => bits.at(-1 - i) ?? '').join(''));
/** The first of 13 digits has no bars. It says which of the next six are even. */
const PARITY = '000000 001011 001101 001110 010011 011001 011100 010101 010110 011010'.split(' ');

function product(digits: string): string {
  // 12 digits are 13 with a zero in front
  const [first, all] = digits.length === 13 ? [Number(digits[0]), digits.slice(1)] : [0, digits];
  const half = all.length / 2;
  const left = Array.from(
    all.slice(0, half),
    (digit, i) => (PARITY[first]?.[i] === '1' ? EVEN : ODD)[Number(digit)] ?? '',
  );
  const right = Array.from(all.slice(half), (digit) => RIGHT[Number(digit)] ?? '');
  return ['101', ...left, '01010', ...right, '101'].join('');
}

/** The bars of a value that the kind can hold (`barcodeError` says so), as `1` and `0`. */
export function barsOf(value: string, kind: BarcodeKind): string {
  if (isProduct(kind)) return product(fullValue(value, kind));
  if (kind === 'code_39') return code39(value);
  if (kind === 'itf') return itf(value);
  return kind === 'codabar' ? codabar(value) : fromWidths(code128Widths(value));
}
