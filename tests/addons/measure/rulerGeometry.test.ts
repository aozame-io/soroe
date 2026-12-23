/** The arithmetic of the rulers by example; tests/oracles/rulerGaps.test.ts has the gaps for any boxes. */
import { describe, expect, test } from 'bun:test';

import { gapsBetween, snapTo, straighten, ticksOf } from '../../../src/addons/measure/geometry';

describe('geometry', () => {
  test('ticks: a number at least every 50 pixels of the screen, ten steps between', () => {
    const numbers = (scale: number): number[] =>
      ticksOf(-10, 420, scale)
        .filter((t) => t.size === 'number')
        .map((t) => t.at);
    expect(numbers(1)).toEqual([0, 50, 100, 150, 200, 250, 300, 350, 400]);
    expect(numbers(0.5)).toEqual([0, 100, 200, 300, 400]);
    expect(numbers(0.001)).toEqual([0]);
    expect(ticksOf(0, 25).map((t) => t.size)).toEqual([
      'number',
      'small',
      'small',
      'small',
      'small',
      'half',
    ]);
  });

  test('partly overlapping boxes have no gap; a dashed line leads to a box off to the side', () => {
    const a = { left: 0, top: 0, right: 10, bottom: 10 };
    expect(gapsBetween(a, { left: 5, top: 5, right: 15, bottom: 15 })).toEqual([]);
    expect(gapsBetween(a, { left: 20, top: 30, right: 40, bottom: 50 })).toEqual([
      { from: { x: 10, y: 5 }, to: { x: 20, y: 5 } },
      { from: { x: 20, y: 5 }, to: { x: 20, y: 30 }, dashed: true },
      { from: { x: 5, y: 10 }, to: { x: 5, y: 30 } },
      { from: { x: 5, y: 30 }, to: { x: 20, y: 30 }, dashed: true },
    ]);
  });

  test('snapping takes the nearest edge within reach; Shift keeps the longer side', () => {
    expect(snapTo(12, [0, 10, 15], 5)).toBe(10);
    expect(snapTo(30, [0, 10], 5)).toBe(30);
    expect(snapTo(30, [], 5)).toBe(30);
    expect(straighten({ x: 0, y: 0 }, { x: 9, y: 4 })).toEqual({ x: 9, y: 0 });
    expect(straighten({ x: 0, y: 0 }, { x: 3, y: 4 })).toEqual({ x: 0, y: 4 });
  });
});
