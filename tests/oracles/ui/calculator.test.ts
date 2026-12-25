/**
 * The calculator of Soroe UI (packages/ui/jsx/lib/calc.ts) works in decimal digits and does each sum
 * as the next key is pressed, from left to right.
 *
 *   0.1 + 0.2 =      → 0.3   (not 0.30000000000000004)
 *   2 + 3 × 4 =      → 20    (not 14)
 *   1 ÷ 3 × 3 =      → 1     (not 0.999999999999)
 *
 * Whatever is typed, plus, minus and times give every digit of the exact answer while it has no more
 * than 12 digits, and dividing by a number and multiplying by it again shows the number one began with.
 *
 * Not covered: results of more than 12 digits (rounded, tests/ui/forms/uiCalc.test.ts), percent, and how a
 * number is written in a language.
 */
import { expect } from 'bun:test';

import { array, constantFrom, integer, record, tuple } from 'fast-check';

import { pressAll, shownText, type CalcKey } from '../../../packages/ui/jsx/lib/calc';
import { oracle } from '../oracle';

/** A number as hundredths or thousandths: `units / 10 ** places`. */
type Typed = { units: number; places: number };
type Exact = 'add' | 'subtract' | 'multiply';

/** As a person types it: `-12.50` is 1, 2, point, 5, 0 and then the sign key. */
function typedText({ units, places }: Typed): string {
  const all = String(Math.abs(units)).padStart(places + 1, '0');
  const text = places === 0 ? all : `${all.slice(0, -places)}.${all.slice(-places)}`;
  return units < 0 ? `-${text}` : text;
}
function keysOf(typed: Typed): CalcKey[] {
  const text = typedText(typed);
  const keys = text
    .replace('-', '')
    .split('')
    .map((c): CalcKey => (c === '.' ? 'point' : (c as CalcKey)));
  return text.startsWith('-') ? [...keys, 'negate'] : keys;
}

/** A fraction of whole numbers, as text without zeros at the end. The bottom is a power of ten. */
function written(top: bigint, places: number): string {
  const all = (top < 0n ? -top : top).toString().padStart(places + 1, '0');
  const whole = places === 0 ? all : all.slice(0, -places);
  const part = places === 0 ? '' : all.slice(-places).replace(/0+$/u, '');
  return `${top < 0n ? '-' : ''}${whole}${part === '' ? '' : `.${part}`}`;
}

type Sum = { first: Typed; rest: [Exact, Typed][] };
const small = record({
  units: integer({ min: -9999, max: 9999 }),
  places: integer({ min: 0, max: 2 }),
});

oracle<Sum>({
  law: 'for every sum of plus, minus and times, the calculator shows every digit of the exact answer, worked out from left to right',
  authority:
    'docs/ui/components/calculator.md ("from left to right", "Tenths are exact") and the story Components/Calculator',
  inputs: record({
    first: small,
    rest: array(tuple(constantFrom<Exact>('add', 'subtract', 'multiply'), small), {
      minLength: 1,
      maxLength: 2,
    }),
  }),
  edges: [
    { first: { units: 1, places: 1 }, rest: [['add', { units: 2, places: 1 }]] },
    {
      first: { units: 2, places: 0 },
      rest: [
        ['add', { units: 3, places: 0 }],
        ['multiply', { units: 4, places: 0 }],
      ],
    },
    { first: { units: 110, places: 2 }, rest: [['add', { units: 190, places: 2 }]] },
    { first: { units: 0, places: 0 }, rest: [['subtract', { units: 5, places: 2 }]] },
    { first: { units: -9999, places: 2 }, rest: [['multiply', { units: -9999, places: 2 }]] },
    { first: { units: 3, places: 1 }, rest: [['subtract', { units: 1, places: 1 }]] },
  ],
  check: async ({ first, rest }) => {
    const keys = [
      ...keysOf(first),
      ...rest.flatMap(([operator, typed]) => [operator, ...keysOf(typed)]),
      'equals' as const,
    ];
    // Whole numbers over a power of ten, so that no fraction of the machine is in the answer
    let [top, places] = [BigInt(first.units), first.places];
    rest.forEach(([operator, typed]) => {
      const other = BigInt(typed.units);
      if (operator === 'multiply') [top, places] = [top * other, places + typed.places];
      else {
        const sign = operator === 'add' ? 1n : -1n;
        const both = Math.max(places, typed.places);
        top =
          top * 10n ** BigInt(both - places) + sign * other * 10n ** BigInt(both - typed.places);
        places = both;
      }
    });
    const state = pressAll(keys);
    expect(state.error).toBeUndefined();
    expect(shownText(state)).toBe(written(top, places));
  },
});

type Divided = { number: Typed; by: Typed };

oracle<Divided>({
  law: 'for every number and every divisor that is not zero, dividing and then multiplying by the divisor shows the number again',
  authority:
    'docs/ui/components/calculator.md ("A division keeps more digits than it shows") and the comment on divide in packages/ui/jsx/lib/decimal.ts',
  inputs: record({
    number: record({
      units: integer({ min: -999_999_999, max: 999_999_999 }),
      places: integer({ min: 0, max: 3 }),
    }),
    by: record({
      units: integer({ min: 1, max: 999_999 }),
      places: integer({ min: 0, max: 3 }),
    }),
  }),
  edges: [
    { number: { units: 1, places: 0 }, by: { units: 3, places: 0 } },
    { number: { units: 2, places: 0 }, by: { units: 7, places: 0 } },
    { number: { units: 1000, places: 0 }, by: { units: 999_999, places: 3 } },
    { number: { units: -1, places: 3 }, by: { units: 999_999, places: 0 } },
    { number: { units: 0, places: 0 }, by: { units: 7, places: 1 } },
    { number: { units: 999_999_999, places: 0 }, by: { units: 1, places: 3 } },
  ],
  check: async ({ number, by }) => {
    const state = pressAll([
      ...keysOf(number),
      'divide',
      ...keysOf(by),
      'multiply',
      ...keysOf(by),
      'equals',
    ]);
    expect(shownText(state)).toBe(written(BigInt(number.units), number.places));
  },
});
