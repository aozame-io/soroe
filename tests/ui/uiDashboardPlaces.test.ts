/** Where a key or a pointer takes a widget of a dashboard, and which sizes it can have. */
import { describe, expect, test } from 'bun:test';

import {
  gapNear,
  placeForArrow,
  sizeAfter,
  sizeOf,
  stepForArrow,
} from '../../packages/ui/jsx/lib/dashboardPlaces';

describe('the size of a widget', () => {
  test('is whole numbers from 1 to 4, whatever was saved', () => {
    expect(sizeOf({})).toEqual({ width: 1, height: 1 });
    expect(sizeOf({ width: 9, height: 0 })).toEqual({ width: 4, height: 1 });
    expect(sizeOf({ width: Number.NaN, height: 2.4 })).toEqual({ width: 1, height: 2 });
  });
  test('stops at its ends', () => {
    expect(sizeAfter({ width: 2, height: 1 }, { width: 1 }, 4)).toEqual({ width: 3, height: 1 });
    expect(sizeAfter({ width: 4, height: 1 }, { width: 1 }, 4)).toBeUndefined();
    expect(sizeAfter({ width: 1, height: 1 }, { height: -1 }, 4)).toBeUndefined();
    expect(sizeAfter({ width: 1, height: 3 }, { height: 9 }, 4)).toEqual({ width: 1, height: 4 });
  });
  test('where fewer columns fit, a step starts from what is seen', () => {
    expect(sizeAfter({ width: 4, height: 1 }, { width: -1 }, 2)).toEqual({ width: 1, height: 1 });
    // Changing only the height does not forget how wide it is where there is room
    expect(sizeAfter({ width: 4, height: 1 }, { height: 1 }, 2)).toEqual({ width: 4, height: 2 });
    expect(sizeAfter({ width: 4, height: 1 }, { width: 1 }, 1)).toBeUndefined();
  });
});

describe('the gap at a pointer', () => {
  const box = (left: number, top: number, width = 90, height = 90) => ({
    left,
    top,
    right: left + width,
    bottom: top + height,
  });
  // Two beside each other, and one below that has the line to itself
  const boxes = [box(0, 0), box(100, 0), box(0, 100, 190)];
  test('is before or after the nearest widget', () => {
    expect(gapNear(boxes, 10, 50, false)).toBe(0);
    expect(gapNear(boxes, 80, 50, false)).toBe(1);
    expect(gapNear(boxes, 180, 50, false)).toBe(2);
    expect(gapNear(boxes, 900, 50, false)).toBe(2);
  });
  test('is above or below a widget that has the line to itself', () => {
    expect(gapNear(boxes, 180, 110, false)).toBe(2);
    expect(gapNear(boxes, 10, 180, false)).toBe(3);
  });
  test('turns around where lines go from right to left', () => {
    expect(gapNear([box(100, 0), box(0, 0)], 180, 50, true)).toBe(0);
    expect(gapNear([box(100, 0), box(0, 0)], 110, 50, true)).toBe(1);
  });
  test('is the first where there is nothing', () => {
    expect(gapNear([], 10, 10, false)).toBe(0);
  });
});

test('the arrows go through the order, and stop at its ends', () => {
  const to = (key: string, at: number, rtl = false) => placeForArrow(key, at, 4, rtl);
  expect([to('ArrowRight', 1), to('ArrowDown', 1), to('ArrowLeft', 1), to('ArrowUp', 1)]).toEqual([
    2, 2, 0, 0,
  ]);
  expect([to('ArrowRight', 1, true), to('ArrowLeft', 1, true)]).toEqual([0, 2]);
  expect([to('Home', 2), to('End', 2), to('ArrowUp', 0), to('End', 3)]).toEqual([0, 3, 0, 3]);
  expect(to('a', 1)).toBeUndefined();
  expect([stepForArrow('ArrowRight', false), stepForArrow('ArrowRight', true)]).toEqual([
    { width: 1 },
    { width: -1 },
  ]);
  expect([stepForArrow('ArrowUp', false), stepForArrow('Home', false)]).toEqual([
    { height: -1 },
    undefined,
  ]);
});
