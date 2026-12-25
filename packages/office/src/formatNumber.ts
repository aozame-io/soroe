/** Writes a number by the pieces of a format: digits, separators, percent, exponents and fractions. */
import type { FormatToken } from './formatParts';

/**
 * A number of zero or more, rounded to a count of decimals the way Excel does it: by the 15 digits it
 * shows, half up. `toFixed` goes by the binary number, and makes 1.00 of 1.005.
 */
function rounded(value: number, decimals: number): [whole: string, part: string] {
  const [mantissa = '0', exponent = '0'] = value.toExponential(14).split('e');
  const digits = mantissa.replace('.', '');
  /** How many digits stand before the point. */
  const point = Number(exponent) + 1;
  const keep = point + decimals;
  if (keep < 0) return ['0', '0'.repeat(decimals)];
  let kept = digits.slice(0, keep).padEnd(keep, '0');
  if (Number(digits[keep] ?? 0) >= 5) kept = String(BigInt(`0${kept}`) + 1n);
  kept = kept.padStart(keep, '0').padStart(decimals + 1, '0');
  const at = kept.length - decimals;
  return [kept.slice(0, at).replace(/^0+(?=\d)/u, ''), kept.slice(at)];
}

const trimmed = (number: string): string =>
  number.includes('.') ? number.replace(/0+$/u, '').replace(/\.$/u, '') : number;

/** A number without a format: up to eleven characters, as a cell shows it. */
export function general(value: number): string {
  if (value === 0) return '0';
  const size = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  const power = Math.floor(Math.log10(size));
  const plain = power >= -5 && power < 11;
  if (plain) {
    const [whole, part] = rounded(size, Math.min(9, Math.max(0, 10 - Math.max(1, power + 1))));
    const text = trimmed(`${whole}.${part}`);
    // A small number that would lose digits is written with an exponent
    if (size >= 1e-4 || Number(text) === Number(size.toPrecision(6))) return sign + text;
  }
  const [mantissa = '', exponent = ''] = size.toExponential(5).split('e');
  const digits = exponent.slice(1).padStart(2, '0');
  return `${sign}${trimmed(mantissa)}E${exponent[0] ?? '+'}${digits}`;
}

const isDigit = (token: FormatToken | undefined): token is FormatToken & { type: 'digit' } =>
  token?.type === 'digit';

/** The empty place of a `?`, as wide as a digit. */
const GAP = '\u2007';
const filler = { 0: '0', '#': '', '?': GAP } as const;

/** The digits of a whole number in the places of the format, from the last place to the first. */
function wholePart(tokens: readonly FormatToken[], digits: string, grouped: boolean): string {
  const written: string[] = [];
  const first = tokens.findIndex(isDigit);
  let left = digits === '0' ? '' : digits;
  let count = 0;
  const put = (digit: string): void => {
    if (grouped && count > 0 && count % 3 === 0 && digit !== GAP) written.unshift(',');
    written.unshift(digit);
    count += 1;
  };
  tokens.toReversed().forEach((token, back) => {
    const at = tokens.length - 1 - back;
    if (token.type === 'literal') written.unshift(token.text);
    if (token.type === 'percent') written.unshift('%');
    if (token.type !== 'digit') return;
    // The first place takes all that is left
    // oxlint-disable-next-line no-restricted-syntax -- the first place goes on until no digit is left
    for (;;) {
      const digit = left.at(-1);
      left = left.slice(0, -1);
      const shown = digit ?? filler[token.pad];
      if (shown !== '') put(shown);
      if (at !== first || left === '') break;
    }
  });
  return written.join('');
}

function decimalPart(tokens: readonly FormatToken[], digits: string): string {
  const used = digits.replace(/0+$/u, '').length;
  let at = 0;
  return tokens
    .map((token) => {
      if (token.type === 'literal') return token.text;
      if (token.type === 'percent') return '%';
      if (token.type !== 'digit') return '';
      at += 1;
      return at <= used ? (digits[at - 1] ?? '') : filler[token.pad];
    })
    .join('');
}

const countDigits = (tokens: readonly FormatToken[]): number => tokens.filter(isDigit).length;

/** The number with its point moved, without the error that multiplying by 100 or 0.001 brings. */
function shifted(value: number, places: number): number {
  const [mantissa = '0', power = '0'] = value.toExponential().split('e');
  return Number(`${mantissa}e${Number(power) + places}`);
}

/** The number in the places around the point: `#,##0.00`. */
function decimal(tokens: readonly FormatToken[], value: number): string {
  const point = tokens.findIndex(({ type }) => type === 'point');
  const whole = point === -1 ? tokens : tokens.slice(0, point);
  const part = point === -1 ? [] : tokens.slice(point + 1);
  // A comma behind the last digit makes thousands of it; one between digits groups them
  const last = tokens.findLastIndex(isDigit);
  const thousands = tokens.slice(last + 1).filter(({ type }) => type === 'comma').length;
  const lastWhole = whole.findLastIndex(isDigit);
  const grouped = whole.slice(0, lastWhole).some(({ type }) => type === 'comma');
  const percents = tokens.filter(({ type }) => type === 'percent').length;
  // By moving the point, not by multiplying: 0.285 * 100 is 28.499999999999996
  const scaled = shifted(value, percents * 2 - thousands * 3);
  const [digits, decimals] = rounded(scaled, countDigits(part));
  const start = wholePart(whole, digits, grouped);
  return point === -1 ? start : `${start}.${decimalPart(part, decimals)}`;
}

/** `0.00E+00`. More places before the point keep the exponent at their count: `##0.0E+0` steps by three. */
function scientific(tokens: readonly FormatToken[], value: number): string {
  const at = tokens.findIndex(({ type }) => type === 'exponent');
  const exponent = tokens[at];
  const front = tokens.slice(0, at);
  const point = front.findIndex(({ type }) => type === 'point');
  const step = Math.max(1, countDigits(point === -1 ? front : front.slice(0, point)));
  const decimals = point === -1 ? 0 : countDigits(front.slice(point));
  const powerOf = (number: number): number =>
    number === 0 ? 0 : Math.floor(Number(number.toExponential().split('e')[1]) / step) * step;
  let power = powerOf(value);
  // 9.99 to one decimal is 10.0, which is 1.0 of the next power
  if (rounded(shifted(value, -power), decimals)[0].length > step) power += step;
  const sign = power < 0 ? '-' : exponent?.type === 'exponent' && exponent.plus ? '+' : '';
  const places = tokens.slice(at + 1);
  const digits = String(Math.abs(power)).padStart(
    places.filter((token) => isDigit(token) && token.pad === '0').length,
    '0',
  );
  const rest = places.map((token) => (token.type === 'literal' ? token.text : '')).join('');
  return `${decimal(front, shifted(value, -power))}E${sign}${digits}${rest}`;
}

/** The nearest fraction whose lower number is at most `most`. */
function nearestFraction(value: number, most: number): [upper: number, lower: number] {
  let best: [number, number] = [Math.round(value), 1];
  // oxlint-disable-next-line no-restricted-syntax -- up to 999 tries for a cell, without a list for them
  for (let lower = 2; lower <= most; lower += 1) {
    const upper = Math.round(value * lower);
    if (Math.abs(value - upper / lower) < Math.abs(value - best[0] / best[1]) - 1e-12)
      best = [upper, lower];
  }
  return best;
}

/** `# ?/?`: a whole number and a fraction. `?/8` names the lower number itself. */
function fraction(tokens: readonly FormatToken[], value: number): string {
  const slash = tokens.findIndex(({ type }) => type === 'slash');
  let start = slash;
  // oxlint-disable-next-line no-restricted-syntax -- steps back over the digits in front of the slash
  while (isDigit(tokens[start - 1])) start -= 1;
  const written = tokens
    .slice(slash + 1)
    .map((token) =>
      token.type === 'literal' ? token.text : token.type === 'digit' ? token.pad : '',
    )
    .join('');
  const fixed = Number(/^[1-9]\d*/u.exec(written)?.[0] ?? 0);
  const places = Math.min(3, Math.max(1, countDigits(tokens.slice(slash + 1))));
  const hasWhole = tokens.slice(0, start).some(isDigit);
  let whole = hasWhole ? Math.floor(value) : 0;
  let [upper, lower] =
    fixed > 0
      ? [Math.round((value - whole) * fixed), fixed]
      : nearestFraction(value - whole, 10 ** places - 1);
  if (hasWhole && upper === lower) [whole, upper, lower] = [whole + 1, 0, 1];
  if (hasWhole && upper === 0) return String(whole);
  return `${whole > 0 ? `${whole} ` : ''}${upper}/${lower}`;
}

/** The number, which is not below zero, by the format. The sign is the caller's. */
export function formatDigits(tokens: readonly FormatToken[], value: number): string {
  const has = (type: FormatToken['type']): boolean => tokens.some((token) => token.type === type);
  if (has('general'))
    return tokens
      .map((token) =>
        token.type === 'general' ? general(value) : token.type === 'literal' ? token.text : '',
      )
      .join('');
  if (has('exponent')) return scientific(tokens, value);
  if (has('slash') && has('digit')) return fraction(tokens, value);
  return decimal(tokens, value);
}
