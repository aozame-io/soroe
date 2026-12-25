/** Where a key or a pointer takes a widget of a dashboard, and which sizes it can have. */
import { describe, expect, test } from 'bun:test';

import { sizeAfter, sizeOf, stepForArrow } from '../../../packages/ui/jsx/lib/dashboardPlaces';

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

test('an arrow on the corner changes one side, and turns around from right to left', () => {
  expect([stepForArrow('ArrowRight', false), stepForArrow('ArrowRight', true)]).toEqual([
    { width: 1 },
    { width: -1 },
  ]);
  expect([stepForArrow('ArrowUp', false), stepForArrow('Home', false)]).toEqual([
    { height: -1 },
    undefined,
  ]);
});
