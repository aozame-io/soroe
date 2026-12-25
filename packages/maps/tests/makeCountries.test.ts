/** How the maps of one country are made from Natural Earth: which shape a part is in, and with which corners. */
import { describe, expect, test } from 'bun:test';

import { countryFile } from '../../../scripts/maps/countries';
import { COUNTRIES, type Country } from '../../../scripts/maps/countryList';
import { NAMES } from '../../../scripts/maps/countryNames';
import { sizeOf, type Feature, type Ring } from '../../../scripts/maps/shapefile';
import { merged, simplified } from '../../../scripts/maps/topology';

const countryOf = (file: string): Country => {
  const found = COUNTRIES.find((country) => country.file === file);
  if (found === undefined) throw new Error(`no ${file}`);
  return found;
};

/** The shape and the region that a part of a country is counted in. */
const placeOf = (file: string, props: Record<string, string>) => {
  const { idOf, regionOf } = countryOf(file);
  const id = idOf(props);
  return id === null ? null : [id, regionOf?.(id, props)];
};

describe('the shape and the region of a part', () => {
  test.each([
    ['united-states', { iso_3166_2: 'US-CA', region: 'West' }, ['US-CA', 'west']],
    [
      'china',
      { iso_a2: 'CN', iso_3166_2: 'CN-GD', region: 'South Central China' },
      ['CN-GD', 'south-central-china'],
    ],
    ['china', { iso_a2: 'HK', region: '' }, ['CN-HK', 'south-central-china']],
    ['china', { iso_a2: 'TW', region: 'Taiwan' }, ['CN-TW', 'east-china']],
    ['china', { iso_a2: 'CN', iso_3166_2: 'CN-FJ', region: '' }, ['CN-FJ', 'east-china']],
    ['united-kingdom', { region: 'Greater London' }, ['E12000007', 'england']],
    ['united-kingdom', { region: 'East Wales' }, ['W92000004', '']],
    ['france', { region: 'Bretagne' }, ['FR-BRE', 'metropolitan']],
    ['france', { region: 'Réunion' }, ['FR-974', 'overseas']],
    ['germany', { iso_3166_2: 'DE-BY' }, ['DE-BY', undefined]],
  ])('%s: %o', (file, props, expected) => {
    expect(placeOf(file, props)).toEqual(expected);
  });

  test('the Paracel Islands, which have no code, are left out', () => {
    expect(placeOf('china', { iso_a2: 'CN', iso_3166_2: 'CN-X01~' })).toBeNull();
  });
});

// Two neighbors, clockwise as in a shapefile. Their border is bent by a hair at [1, 1].
const LEFT: Ring = [
  [0, 0],
  [0, 2],
  [1, 2],
  [1.001, 1],
  [1, 0],
];
const RIGHT: Ring = [
  [1, 0],
  [1.001, 1],
  [1, 2],
  [2, 2],
  [2, 0],
];

describe('the outlines', () => {
  test('neighbors that become one shape lose the border between them', () => {
    const [outline, ...others] = merged([LEFT, RIGHT]);
    expect(others).toEqual([]);
    expect(outline).toHaveLength(6);
    expect(outline).not.toContainEqual([1.001, 1]);
    expect(Math.abs(sizeOf(outline ?? []))).toBeCloseTo(8, 9);
  });

  test('neighbors still have the same corners along their border after it is simplified', () => {
    const shapes = (tolerance: number): Ring[][] =>
      simplified([[LEFT], [RIGHT]], { tolerance, smallest: 0 });
    shapes(0.01).forEach(([ring]) => {
      expect(ring).not.toContainEqual([1.001, 1]);
      expect(ring).toContainEqual([1, 0]);
      expect(ring).toContainEqual([1, 2]);
    });
    shapes(0.0001).forEach(([ring]) => {
      expect(ring).toContainEqual([1.001, 1]);
    });
  });

  test('a small island goes, but not the only land of a shape', () => {
    const islet: Ring = [
      [5, 5],
      [5, 5.1],
      [5.1, 5.1],
      [5.1, 5],
    ];
    const options = { tolerance: 0.01, smallest: 1 };
    expect(simplified([[LEFT, islet]], options)[0]).toHaveLength(1);
    expect(simplified([[islet]], options)[0]).toHaveLength(1);
  });
});

describe('the file of a country', () => {
  /** A square for each shape that China has a name for. */
  const squares = Object.keys(NAMES['china']?.names ?? {}).map((id, at): Feature => {
    const isOwn = ['CN-HK', 'CN-MO', 'CN-TW'].includes(id);
    const [west, east] = [80 + at, 80.5 + at];
    return {
      props: { iso_a2: isOwn ? id.slice(3) : 'CN', iso_3166_2: id, region: 'East China' },
      rings: [
        [
          [west, 30],
          [west, 31],
          [east, 31],
          [east, 30],
        ],
      ],
    };
  });

  test('has Taiwan only in the second map', () => {
    const [first = '', second = ''] = countryFile(countryOf('china'), squares, '0').split(
      'export const chinaWithTaiwan',
    );
    expect(first).toContain("'CN-GD;east-china;Guangdong;");
    expect(first).not.toContain("'CN-TW;");
    expect(second).toContain("'CN-TW;east-china;");
  });

  test('is not written when a shape has no name, or a name no shape', () => {
    expect(() => countryFile(countryOf('china'), squares.slice(1), '0')).toThrow('and names for');
  });
});
