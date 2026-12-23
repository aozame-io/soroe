/**
 * The value axis of a chart holds every number it is given, with lines at round numbers; and a stack
 * of bars is as high as its numbers together.
 *
 *   scaleOf(0, 610)        → 0, 200, 400, 600, 800
 *   scaleOf(-3200, 12400)  → -5000, 0, 5000, 10000, 15000
 *   stackOf([240, 130, 50]) → 0–240, 240–370, 370–420
 *
 * The expected answer is not another way to find the steps. It is what makes an axis readable, said
 * of the result: nothing is outside it, the lines are evenly apart at 1, 2 or 5 times a power of
 * ten, and there are neither too many nor too few of them.
 *
 * Not covered: numbers so large or so close together that a 64-bit float cannot hold the steps
 * between them (above 1e12, or a range below a millionth of the numbers themselves).
 */
import { expect } from 'bun:test';

import { array, constantFrom, double, integer, oneof, option, tuple } from 'fast-check';

import { stackOf } from '../../packages/charts/src/data';
import { placeOf, scaleOf } from '../../packages/charts/src/scale';
import { oracle } from './oracle';

const amount = oneof(
  integer({ min: -1_000_000, max: 1_000_000 }),
  double({ min: -1000, max: 1000, noNaN: true }).map((n) => Number(n.toFixed(3))),
  constantFrom(0, 1, -1, 0.001, 999_999_999),
);

/** 1, 2 or 5 times a power of ten. */
function isRound(step: number): boolean {
  const digit = step / 10 ** Math.floor(Math.log10(step));
  return [1, 2, 5, 10].some((d) => Math.abs(digit - d) < 1e-6);
}

oracle({
  law: 'For every pair of numbers, the axis holds both, and its lines are evenly apart at round numbers',
  authority:
    'docs/ui/charts.md "The value axis": it starts and ends on a line, and the lines are 1, 2 or 5 times a power of ten apart',
  inputs: tuple(amount, amount, integer({ min: 2, max: 8 })),
  edges: [
    [0, 0, 5],
    [5, 5, 5],
    [-5, -5, 5],
    [0, 610, 5],
    [-3200, 12_400, 5],
    [0, 0.1, 5],
    [0.1, 0.3, 5],
    [999_999_999, 0, 5],
    [7, 3, 2],
  ] satisfies [number, number, number][],
  check: async ([a, b, lines]: [number, number, number]) => {
    const { min, max, ticks } = scaleOf(a, b, lines);
    expect(min).toBeLessThanOrEqual(Math.min(a, b));
    expect(max).toBeGreaterThanOrEqual(Math.max(a, b));
    expect(ticks[0]).toBe(min);
    expect(ticks.at(-1)).toBe(max);
    expect(ticks.length).toBeGreaterThanOrEqual(2);
    // The step is at most 2.5 times the one asked for, and the ends go out by less than a step each
    expect(ticks.length - 1).toBeLessThanOrEqual(lines + 2);
    const step = (max - min) / (ticks.length - 1);
    expect(isRound(step)).toBe(true);
    ticks.forEach((tick, index) => {
      expect(Math.abs(tick - (min + index * step))).toBeLessThan(step * 1e-6);
    });
    // Both numbers have a place on it, and the larger is not below the smaller
    const scale = { min, max, ticks };
    expect(placeOf(scale, Math.max(a, b))).toBeGreaterThanOrEqual(placeOf(scale, Math.min(a, b)));
    expect(placeOf(scale, min)).toBe(0);
    expect(placeOf(scale, max)).toBe(100);
  },
});

oracle({
  law: 'For every row, the parts of its stack touch, in order, and reach the sum of what is above zero and of what is below',
  authority:
    'docs/ui/charts.md "Stacked bars": the height of a bar is the sum of its series; numbers below zero go down from the zero line',
  inputs: array(option(integer({ min: -500, max: 500 }), { nil: null }), { maxLength: 8 }),
  edges: [[], [null], [0, 0], [240, 130, 50], [5, -3, 2, -4], [null, 7, null]],
  check: async (values) => {
    const parts = stackOf(values);
    expect(parts).toHaveLength(values.length);
    values.forEach((value, index) => {
      const part = parts[index];
      // A gap has no part, and every part is as long as its number
      if (value === null) expect(part).toBeNull();
      else expect((part?.to ?? Number.NaN) - (part?.from ?? Number.NaN)).toBe(value);
    });
    // On each side of zero the parts are a chain: the first starts at zero, the next where it ended
    for (const side of [1, -1]) {
      const chain = parts.filter((part, index) => {
        const value = values[index] ?? null;
        return part !== null && value !== null && (side === 1 ? value >= 0 : value < 0);
      });
      chain.forEach((part, index) => {
        expect(part?.from).toBe(index === 0 ? 0 : (chain[index - 1]?.to ?? Number.NaN));
      });
    }
  },
});
