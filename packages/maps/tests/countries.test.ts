/** The maps of one country: which place is in which state, and how each map is framed and named. */
import { afterEach, describe, expect, test } from 'bun:test';

import { setupDom } from '../../../tests/dom';
import { all, clear, draw, one } from '../../../tests/stage';
import { china, chinaWithTaiwan } from '../src/data/china';
import { france } from '../src/data/france';
import { germany } from '../src/data/germany';
import { unitedKingdom } from '../src/data/unitedKingdom';
import { unitedStates } from '../src/data/unitedStates';
import { decodeRings, type Point } from '../src/geo/codec';
import type { MapData } from '../src/geo/data';
import type { WorldMapProps } from '../src/index';
import { PLACES } from './countryPlaces';

setupDom();
const { WorldMap } = await import('../src/index');
const { focusOn, wrap } = await import('../src/view');
afterEach(clear);

const crossings = (ring: readonly Point[], [x, y]: Point): number =>
  ring.filter(([ax, ay], at) => {
    const [bx, by] = ring.at(at - 1) ?? [ax, ay];
    return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax;
  }).length;

/** The codes of the shapes that a place is in. A ring inside another is a hole. */
const at = (place: Point, map: MapData): string[] =>
  map.shapes
    .filter(
      ({ rings }) =>
        decodeRings(rings, map.precision).reduce((sum, ring) => sum + crossings(ring, place), 0) %
          2 ===
        1,
    )
    .map(({ id }) => id);

describe.each([...PLACES])('the map of $name', ({ map, places }) => {
  test('has each state once, with its capital in it and in no other', () => {
    expect(map.shapes.map(({ id }) => id).toSorted()).toEqual(Object.keys(places).toSorted());
    Object.entries(places).forEach(([id, place]) => {
      expect(at(place, map), id).toEqual([id]);
    });
  });

  test('has a name for each in every language of the data', () => {
    const [{ names: first = {} } = {}] = map.shapes;
    const languages = Object.keys(first);
    expect(languages).toContain('ja');
    expect(languages).toContain('zh');
    map.shapes.forEach(({ id, name, names }) => {
      expect(name, id).toMatch(/^\p{Lu}/u);
      expect(Object.keys(names ?? {}), id).toEqual(languages);
      expect(names?.['ja'], id).toMatch(/[\p{sc=Han}\p{sc=Katakana}]/u);
      expect(names?.['zh'], id).toMatch(/^[\p{sc=Han}-]+$/u);
    });
    ['ja', 'zh', ...languages].forEach((language) => {
      const names = map.shapes.map((shape) => shape.names?.[language]);
      expect(new Set(names).size, language).toBe(names.length);
    });
  });

  test('is drawn whole, inside its frame, and says what its shapes are', () => {
    draw(WorldMap, { label: 'Sales', map, locale: 'ja', data: [], value: 'sales' });
    expect(all('path[role]')).toHaveLength(map.shapes.length);
    const [left = 0, top = 0, width = 0, height = 0] = (
      one('svg[data-plot]').getAttribute('viewBox') ?? ''
    )
      .split(' ')
      .map(Number);
    all('path[role]').forEach((path) => {
      const [, x, y] = /^M(-?[\d.]+) (-?[\d.]+)/u.exec(path.getAttribute('d') ?? '') ?? [];
      const { id } = path.dataset;
      expect(Number(x), id).toBeGreaterThan(left);
      expect(Number(x), id).toBeLessThan(left + width);
      expect(Number(y), id).toBeGreaterThan(top);
      expect(Number(y), id).toBeLessThan(top + height);
    });
    expect(map.heading?.['ja']).not.toBe('国');
  });
});

describe('what is particular to a country', () => {
  test('Taiwan is on the second map of China only, and Kinmen with it', () => {
    expect(china.shapes).toHaveLength(33);
    expect(chinaWithTaiwan.shapes.slice(0, 33)).toEqual([...china.shapes]);
    (
      [
        [121.53, 25.04],
        [118.35, 24.45],
      ] as const
    ).forEach((place) => {
      expect(at(place, china)).toEqual([]);
      expect(at(place, chinaWithTaiwan)).toEqual(['CN-TW']);
    });
  });

  test('borders in the Himalayas are those of who controls the area', () => {
    expect(at([79.5, 35.2], china)).toEqual(['CN-XJ']);
    expect(at([91.87, 27.59], china)).toEqual([]);
  });

  test('the Great Lakes are cut out of the states around them', () => {
    const lakes: readonly Point[] = [
      [-87, 43.5],
      [-87.5, 47.5],
      [-82.5, 45],
      [-81.2, 42.2],
      [-77.8, 43.6],
    ];
    lakes.forEach((lake) => {
      expect(at(lake, unitedStates)).toEqual([]);
    });
  });

  test('neighbors share every corner of their border', () => {
    const corners = (id: string): Set<string> => {
      const shape = germany.shapes.find((one_) => one_.id === id);
      return new Set(
        decodeRings(shape?.rings ?? '', germany.precision)
          .flat()
          .map(String),
      );
    };
    // Berlin lies inside Brandenburg: all of its outline is a border
    const around = corners('DE-BB');
    expect(corners('DE-BE').size).toBeGreaterThan(10);
    expect([...corners('DE-BE')].filter((corner) => !around.has(corner))).toEqual([]);
  });
});

describe('a map of one country', () => {
  const show = (props: Partial<WorldMapProps>): void =>
    draw(WorldMap, { label: 'Sales', locale: 'en', ...props });
  const ids = (): (string | undefined)[] => all('path[role]').map((el) => el.dataset['id']);
  const said = (id: string): string | null =>
    one(`path[data-id="${id}"][role]`).getAttribute('aria-label');

  test('says the names in the language of the country, and in English elsewhere', () => {
    show({ map: germany, locale: 'de' });
    expect(said('DE-BY')).toBe('Bayern');
    show({ map: france, locale: 'fr' });
    expect(said('FR-BRE')).toBe('Bretagne');
    show({ map: france, locale: 'es' });
    expect(said('FR-BRE')).toBe('Brittany');
  });

  test('takes its parts as a focus', () => {
    show({ map: unitedKingdom, focus: 'england', only: true });
    expect(ids()).toHaveLength(9);
    show({ map: france, focus: 'metropolitan', only: true });
    expect(ids()).toHaveLength(13);
    show({ map: unitedStates, focus: 'northeast', only: true });
    expect(ids()).toHaveLength(9);
    show({ map: china, focus: 'south-central-china', only: true });
    expect(ids()).toEqual(['CN-GD', 'CN-GX', 'CN-HA', 'CN-HB', 'CN-HI', 'CN-HK', 'CN-HN', 'CN-MO']);
  });

  test('has what lies far away in frames of its own, until something is in focus', () => {
    show({ map: unitedStates });
    expect(all('rect')).toHaveLength(2);
    show({ map: france });
    expect(all('rect')).toHaveLength(5);
    show({ map: unitedStates, focus: 'US-HI' });
    expect(all('rect')).toHaveLength(0);
  });

  test('every island of Alaska is in the frame of Alaska, also across 180°', () => {
    show({ map: unitedStates });
    const box = one('rect');
    const [x, y, width, height] = ['x', 'y', 'width', 'height'].map((side) =>
      Number(box.getAttribute(side)),
    );
    const starts = [
      ...(one('path[data-id="US-AK"][role]').getAttribute('d') ?? '').matchAll(
        /M(-?[\d.]+) (-?[\d.]+)/gu,
      ),
    ];
    expect(starts.length).toBeGreaterThan(20);
    starts.forEach(([, left, top]) => {
      expect(Number(left)).toBeWithin(x ?? 0, (x ?? 0) + (width ?? 0) + 0.1);
      expect(Number(top)).toBeWithin(y ?? 0, (y ?? 0) + (height ?? 0) + 0.1);
    });
  });
});

describe('on a globe', () => {
  // There are no insets there, so the frame has the parts where they really are
  const wholeOf = (map: MapData) => {
    const focus = focusOn(map, undefined, true);
    if (typeof focus !== 'object' || !('west' in focus)) throw new Error('not a frame');
    const { west, south, east, north } = focus;
    return { west: wrap(west), across: east - west, south, north };
  };

  test('the frame of the United States goes on to Alaska across 180°, not around the globe', () => {
    const { west, across, south, north } = wholeOf(unitedStates);
    expect(west).toBeCloseTo(172, 6);
    expect(across).toBeCloseTo(360 - 72 - 172, 6);
    expect([south, north]).toEqual([18.7, 71.6]);
  });

  test('the frame of France has Guadeloupe, French Guiana and Réunion', () => {
    const { west, across, south } = wholeOf(france);
    expect(west).toBeLessThan(-61);
    expect(west + across).toBeGreaterThan(55);
    expect(south).toBeLessThan(-20);
  });
});
