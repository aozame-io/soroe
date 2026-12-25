/** The map of Japan: which place is in which prefecture, and how it is framed and named. */
import { afterEach, describe, expect, test } from 'bun:test';

import { setupDom } from '../../../tests/dom';
import { all, clear, draw, one } from '../../../tests/stage';
import { japan, japanWithNorthernTerritories } from '../src/data/japan';
import { decodeRings, type Point } from '../src/geo/codec';
import type { MapData } from '../src/geo/data';
import type { WorldMapProps } from '../src/index';
import { focusOn } from '../src/view';

setupDom();
const { WorldMap } = await import('../src/index');
afterEach(clear);

/** Where each prefecture has its office, from its code 1 to 47: longitude and latitude. */
const CAPITALS: readonly Point[] = [
  [141.35, 43.06],
  [140.74, 40.82],
  [141.15, 39.7],
  [140.87, 38.27],
  [140.1, 39.72],
  [140.36, 38.24],
  [140.47, 37.75],
  [140.45, 36.34],
  [139.88, 36.57],
  [139.06, 36.39],
  [139.65, 35.86],
  [140.12, 35.61],
  [139.69, 35.69],
  [139.62, 35.46],
  [139.02, 37.89],
  [137.21, 36.69],
  [136.63, 36.59],
  [136.22, 36.06],
  [138.57, 35.66],
  [138.18, 36.65],
  [136.72, 35.39],
  [138.38, 34.98],
  [136.91, 35.18],
  [136.51, 34.73],
  [135.87, 35],
  [135.76, 35.02],
  [135.52, 34.69],
  [135.18, 34.7],
  [135.83, 34.69],
  [135.17, 34.23],
  [134.24, 35.5],
  [133.05, 35.46],
  [133.93, 34.66],
  [132.46, 34.4],
  [131.47, 34.19],
  [134.55, 34.07],
  [134.04, 34.33],
  [132.77, 33.84],
  [133.53, 33.56],
  [130.42, 33.6],
  [130.3, 33.25],
  [129.88, 32.76],
  [130.74, 32.79],
  [131.61, 33.23],
  [131.42, 31.91],
  [130.55, 31.58],
  [127.69, 26.21],
];

function holds(ring: readonly Point[], [x, y]: Point): boolean {
  let isInside = false;
  ring.forEach(([ax, ay], at) => {
    const [bx, by] = ring.at(at - 1) ?? [ax, ay];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) isInside = !isInside;
  });
  return isInside;
}

/** The codes of the shapes that a place is in. */
const at = (place: Point, map: MapData = japan): string[] =>
  map.shapes
    .filter(({ rings }) => decodeRings(rings, map.precision).some((ring) => holds(ring, place)))
    .map(({ id }) => id);

describe('the prefectures', () => {
  test('are 47, by their ISO 3166-2 codes, and each has its capital in it', () => {
    const ids = CAPITALS.map((_, index) => `JP-${String(index + 1).padStart(2, '0')}`);
    expect(japan.shapes.map(({ id }) => id)).toEqual(ids);
    expect(CAPITALS.map((place) => at(place))).toEqual(ids.map((id) => [id]));
  });

  test('have their names in three languages, without marks over the letters in English', () => {
    const name = (id: string) => {
      const shape = japan.shapes.find((one_) => one_.id === id);
      return [shape?.name, shape?.names?.['ja'], shape?.names?.['zh']];
    };
    expect(name('JP-01')).toEqual(['Hokkaido', '北海道', '北海道']);
    expect(name('JP-13')).toEqual(['Tokyo', '東京都', '东京都']);
    expect(name('JP-28')).toEqual(['Hyogo', '兵庫県', '兵库县']);
    expect(name('JP-44')).toEqual(['Oita', '大分県', '大分县']);
    japan.shapes.forEach((shape) => {
      expect(shape.name).toMatch(/^[A-Z][a-z]+$/u);
      expect(shape.names?.['ja']).toMatch(/[都道府県]$/u);
      expect(shape.names?.['zh']).toMatch(/[都道府县]$/u);
    });
  });

  test('the islands that Natural Earth has in the next prefecture are in Kagoshima', () => {
    const islands: Record<string, Point> = {
      nagashima: [130.15, 32.18],
      shishijima: [130.235, 32.28],
      amami: [129.45, 28.35],
      kakeroma: [129.25, 28.13],
      kikai: [129.97, 28.32],
      tokunoshima: [128.95, 27.8],
      okinoerabu: [128.6, 27.39],
      yoron: [128.43, 27.045],
    };
    Object.entries(islands).forEach(([island, place]) => {
      expect(at(place), island).toEqual(['JP-46']);
    });
    // What lies beside them stays: Iheya in Okinawa, Amakusa in Kumamoto
    expect(at([127.97, 27.05])).toEqual(['JP-47']);
    expect(at([130.06, 32.36])).toEqual(['JP-43']);
  });

  test('the Northern Territories are in Hokkaido on the second map only', () => {
    const islands: Record<string, Point> = {
      etorofu: [147.8, 45],
      kunashiri: [145.9, 44.15],
      shikotan: [146.75, 43.8],
      habomai: [146.15, 43.51],
    };
    Object.entries(islands).forEach(([island, place]) => {
      expect(at(place), island).toEqual([]);
      expect(at(place, japanWithNorthernTerritories), island).toEqual(['JP-01']);
      expect(place[0]).toBeLessThan(japanWithNorthernTerritories.frame?.east ?? 0);
    });
    expect(japanWithNorthernTerritories.shapes.slice(1)).toEqual(japan.shapes.slice(1));
  });
});

describe('a map of Japan', () => {
  const SHOPS = [
    { prefecture: 'JP-13', shops: 42 },
    { prefecture: 'JP-47', shops: 3 },
  ];
  const base: WorldMapProps = {
    label: 'Shops',
    data: SHOPS,
    country: 'prefecture',
    value: 'shops',
    map: japan,
    locale: 'en',
  };
  const show = (props: Partial<WorldMapProps> = {}): void => draw(WorldMap, { ...base, ...props });
  const box = (): number[] =>
    (one('svg[data-plot]').getAttribute('viewBox') ?? '').split(' ').map(Number);
  const said = (id: string): string | null =>
    one(`path[data-id="${id}"][role]`).getAttribute('aria-label');
  const heading = (): string | null => one('thead th').textContent;

  test('has all of Japan in the frame, in the middle, without being told', () => {
    show();
    expect(all('path[role]')).toHaveLength(47);
    const [x = 0, , width = 0] = box();
    // 23 degrees of the 360 that are 9000 wide, and the middle of the frame is that of the sheet
    expect(width).toBeLessThan(750);
    expect(x + width / 2).toBeCloseTo(0, 0);
    expect(focusOn(japan, undefined)).toEqual(japan.frame);
  });

  test('names the prefectures, and says what they are, in the language of the page', () => {
    show();
    expect(said('JP-13')).toBe('Tokyo: 42');
    expect(heading()).toBe('Prefecture');
    show({ locale: 'ja-JP' });
    expect(said('JP-13')).toBe('東京都: 42');
    expect(said('JP-01')).toBe('北海道: データなし');
    expect(heading()).toBe('都道府県');
    // A language the data has no names in
    show({ locale: 'de' });
    expect(said('JP-13')).toBe('Tokyo: 42');
    expect(heading()).toBe('Prefecture');
    show({ countryLabel: 'Where', names: { 'JP-13': 'HQ' } });
    expect(said('JP-13')).toBe('HQ: 42');
    expect(heading()).toBe('Where');
  });

  test('a region of Japan is a focus like a part of the world', () => {
    show({ focus: 'shikoku', only: true });
    expect(all('path[role]').map((el) => el.dataset['id'])).toEqual([
      'JP-36',
      'JP-37',
      'JP-38',
      'JP-39',
    ]);
    expect(box()[2]).toBeLessThan(80);
    expect(focusOn(japan, 'JP-13')).toBe('JP-13');
    expect(focusOn(japan, 'nowhere')).toBe('nowhere');
    expect(focusOn(japan, 'asia')).toBe('asia');
  });

  test('has corners finer than a unit of the sheet, which is 4 km', () => {
    show();
    expect(one('path[data-id="JP-27"][role]').getAttribute('d')).toMatch(/\d\.\d/u);
  });
});

describe('the islands in a frame of their own', () => {
  const show = (props: Partial<WorldMapProps> = {}): void =>
    draw(WorldMap, { label: 'Japan', map: japan, only: true, ...props });
  const start = (id: string): number[] =>
    (
      /^M(-?[\d.]+) (-?[\d.]+)/u.exec(one(`path[data-id="${id}"][role]`).getAttribute('d') ?? '') ??
      []
    )
      .slice(1)
      .map(Number);
  const rect = () => {
    const box = one('rect');
    const side = (name: string) => Number(box.getAttribute(name));
    return { x: side('x'), y: side('y'), width: side('width'), height: side('height') };
  };

  test('are in the north-west of the whole map, inside its frame, in every projection', () => {
    (['equal-earth', 'mollweide', 'winkel-tripel', 'equirectangular', 'mercator'] as const).forEach(
      (projection) => {
        show({ projection });
        const { x, y, width, height } = rect();
        const [okinawaX = 0, okinawaY = 0] = start('JP-47');
        expect(okinawaX).toBeGreaterThan(x);
        expect(okinawaX).toBeLessThan(x + width);
        expect(okinawaY).toBeGreaterThan(y);
        expect(okinawaY).toBeLessThan(y + height);
        const [left = 0, top = 0, wide = 0] = (one('svg[data-plot]').getAttribute('viewBox') ?? '')
          .split(' ')
          .map(Number);
        expect(x).toBeGreaterThan(left);
        expect(y).toBeGreaterThan(top);
        expect(x + width).toBeLessThan(left + wide / 2);
        // No other prefecture reaches into it: the first corners of all but Okinawa are outside
        japan.shapes.slice(0, 46).forEach(({ id }) => {
          const [px = 0, py = 0] = start(id);
          expect(px > x && px < x + width && py > y && py < y + height, id).toBe(false);
        });
      },
    );
  });

  test('are where they really are as soon as something is in focus', () => {
    show({ focus: 'kyushu' });
    expect(all('rect')).toHaveLength(0);
    // Okinawa is south of Kagoshima, and y grows downwards
    expect(start('JP-47')[1]).toBeGreaterThan(start('JP-46')[1] ?? Infinity);
  });

  test('are where they really are on a round map, and the frame reaches to them', () => {
    (['orthographic', 'azimuthal-equidistant'] as const).forEach((projection) => {
      show({ projection });
      expect(all('rect')).toHaveLength(0);
      const [x = 0, y = 0] = start('JP-47');
      expect(y).toBeGreaterThan(start('JP-46')[1] ?? Infinity);
      const [left = 0, top = 0, width = 0, height = 0] = (
        one('svg[data-plot]').getAttribute('viewBox') ?? ''
      )
        .split(' ')
        .map(Number);
      expect(x).toBeGreaterThan(left);
      expect(x).toBeLessThan(left + width);
      expect(y).toBeGreaterThan(top);
      expect(y).toBeLessThan(top + height);
      // Japan is in the frame, not half of the globe
      expect(width).toBeLessThan(1500);
    });
  });
});
