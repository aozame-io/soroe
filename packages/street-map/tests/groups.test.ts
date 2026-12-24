/** Pins that lie close together become one. */
import { describe, expect, test } from 'bun:test';

import { groupsIn, groupsOf } from '../src/groups';
import { worldOf, worldSize } from '../src/point';

/** So many pixels from the middle of the world, at zoom 10. */
const px = (x: number, y = 0) => ({ x: 0.5 + x / worldSize(10), y: 0.5 + y / worldSize(10) });

describe('groups', () => {
  test('hold what is nearer than 48 pixels to their first pin', () => {
    const groups = groupsOf([px(0), px(47), px(49), px(300)], 10);
    expect(groups.map(({ members }) => members)).toEqual([[0, 1], [2], [3]]);
    expect(groups[0]?.at.x).toBeCloseTo(px(23.5).x, 12);
    expect(groups.map(({ key }) => key)).toEqual(['0-2', '2-1', '3-1']);
  });

  test('a pin between two goes to the nearer', () => {
    const groups = groupsOf([px(0), px(60), px(40)], 10);
    expect(groups.map(({ members }) => members)).toEqual([[0], [1, 2]]);
  });

  test('come apart when the map is one step nearer, and not in between', () => {
    const places = [px(0), px(30)];
    expect(groupsOf(places, 10.99)).toHaveLength(1);
    expect(groupsOf(places, 11)).toHaveLength(2);
  });

  test('0 keeps every pin apart, also those on the same spot', () => {
    expect(groupsOf([px(0), px(0)], 10, 0).map(({ members }) => members)).toEqual([[0], [1]]);
  });

  test('only those in sight are drawn, row by row', () => {
    const center = { latitude: 0, longitude: 0 };
    const groups = groupsOf([px(5000), px(100, 50), px(-100, 50), px(0, -50)], 10);
    const seen = groupsIn(groups, { center, zoom: 10 }, { width: 400, height: 400 });
    expect(seen.map(({ members }) => members[0])).toEqual([3, 2, 1]);
  });
});

/*
 * Pins may come from anybody who can write to the app. The number of steps, and not the time, is what a
 * test can hold on to: each place is asked for its `x` a fixed number of times, however the pins lie.
 */
describe('many pins take no more work each than a few', () => {
  const asked = (count: number, spot: (index: number) => { x: number; y: number }): number => {
    let reads = 0;
    const places = Array.from({ length: count }, (_, index) => {
      const { x, y } = spot(index);
      return {
        get x() {
          reads += 1;
          return x;
        },
        y,
      };
    });
    groupsOf(places, 10);
    return reads / count;
  };

  test.each<[string, (index: number) => { x: number; y: number }]>([
    ['on one spot', () => px(0)],
    ['each just out of reach of the next', (i) => px((i % 200) * 48.1, Math.floor(i / 200) * 48.1)],
    ['packed in a small square', (i) => px((i * 7919) % 97, (i * 104_729) % 89)],
    [
      'all over the world',
      (i) => worldOf({ latitude: ((i * 37) % 170) - 85, longitude: ((i * 71) % 360) - 180 }),
    ],
  ])('%s', (_name, spot) => {
    expect(asked(20_000, spot)).toBeLessThan(60);
  });
});
