/** The outlines: how they are written, cut at the edge of the sheet, laid flat and framed. */
import { describe, expect, test } from 'bun:test';

import { detailed } from '../src/data/detailed';
import { light } from '../src/data/light';
import { decodeRings, encodeRings, type Point } from '../src/geo/codec';
import { placeRing, unwrap } from '../src/geo/cut';
import { shapesOf } from '../src/geo/data';
import { mapFromGeoJson } from '../src/geo/geoJson';
import { latitudesOf, projectionOf, WIDTH } from '../src/geo/project';
import { boxAround, drawShapes, longitudesOf } from '../src/geo/shapes';
import { centerOf, frameBox, idsOf, mainPieces, regionOf, worldBox } from '../src/view';

const SQUARE: Point[] = [
  [10, 10],
  [20, 10],
  [20, 20],
  [10, 20],
];

describe('the text of an outline', () => {
  test('gives the same rings back, rounded to the precision, without the closing corner', () => {
    const closed: Point[] = [...SQUARE, [10, 10]];
    const text = encodeRings(
      [
        closed,
        [
          [-179.994, -0.006],
          [179.996, 0.004],
          [0, 89.999],
        ],
      ],
      2,
    );
    expect(text).not.toContain('\\');
    expect(decodeRings(text, 2)).toEqual([
      SQUARE,
      [
        [-179.99, -0.01],
        [180, 0],
        [0, 90],
      ],
    ]);
    expect(decodeRings('', 2)).toEqual([]);
    // Corners that fall on the same number are one corner, and a ring without corners is left out
    expect(
      decodeRings(
        encodeRings(
          [
            [
              [1, 1],
              [1.001, 1.001],
              [2, 2],
            ],
            [],
          ],
          2,
        ),
        2,
      ),
    ).toEqual([
      [
        [1, 1],
        [2, 2],
      ],
    ]);
  });

  test('the maps of this package are a line of text for each shape', () => {
    expect(shapesOf(['JP;asia;;abc', 'CYN;;Northern Cyprus;def'])).toEqual([
      { id: 'JP', rings: 'abc', region: 'asia' },
      { id: 'CYN', rings: 'def', name: 'Northern Cyprus' },
    ]);
    const ids = light.shapes.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    // Every code of the detailed map is on the light one, so a row is never lost by changing maps
    expect(ids).toEqual(detailed.shapes.map(({ id }) => id));
    expect(ids).toContain('JP');
    expect(ids).toContain('XK');
    expect(light.source).toBe('Natural Earth 5.1.1 (public domain)');
    expect(light.shapes.every(({ rings }) => rings !== '')).toBe(true);
  });
});

describe('a ring on a map with any meridian in the middle', () => {
  test('is one piece where it does not reach the cut, with longitudes from the middle', () => {
    expect(placeRing(SQUARE, 0)).toEqual([SQUARE.map(([x, y]) => [x, y])]);
    expect(placeRing(SQUARE, 150)[0]?.[0]).toEqual([-140, 10]);
    expect(placeRing([], 0)).toEqual([]);
  });

  test('is a piece at each edge where it lies across the cut', () => {
    // The cut of a map around 195° east is at 15° east: through the square
    const pieces = placeRing(SQUARE, -165);
    expect(pieces).toHaveLength(2);
    const lons = pieces.map((piece) => piece.map(([x]) => x));
    expect(lons.flat().every((x) => x >= -180 && x <= 180)).toBe(true);
    expect(Math.max(...(lons[0] ?? []))).toBe(-175);
    expect(Math.min(...(lons[1] ?? []))).toBe(175);
    // Along the edge there is a corner for every degree, for an edge that is a curve
    expect(pieces[0]?.filter(([x]) => x === -180).length).toBeGreaterThan(8);
  });

  test('a ring written across 180° is one line, and a ring around a pole is closed at the pole', () => {
    const across: Point[] = [
      [170, 0],
      [-170, 0],
      [-170, 10],
      [170, 10],
    ];
    expect(unwrap(across)).toEqual({
      corners: [
        [170, 0],
        [190, 0],
        [190, 10],
        [170, 10],
      ],
      turns: 0,
    });
    expect(placeRing(across, 180)).toHaveLength(1);
    expect(placeRing(across, 0)).toHaveLength(2);
    const coast: Point[] = [
      [170, -80],
      [90, -75],
      [0, -70],
      [-90, -75],
      [-170, -80],
    ];
    expect(unwrap(coast).turns).toBe(-1);
    // The land goes from one edge of the sheet to the other, down to the pole
    const land = placeRing(coast, 0).flat();
    expect(land.some(([, lat]) => lat === -90)).toBe(true);
    expect(Math.min(...land.map(([x]) => x))).toBe(-180);
    expect(Math.max(...land.map(([x]) => x))).toBe(180);
    // The same land around another meridian
    expect(placeRing(coast, 100).length).toBeGreaterThanOrEqual(1);
    const north = placeRing(
      coast.map(([lon, lat]): Point => [lon, -lat]),
      0,
    );
    expect(north.flat().some(([, lat]) => lat === 90)).toBe(true);
  });
});

describe('the sheet', () => {
  test('is as wide as the world in every projection, with the middle at 0', () => {
    for (const name of ['equal-earth', 'equirectangular', 'mercator'] as const) {
      const flat = projectionOf(name);
      expect(flat(0, 0)[0]).toBe(0);
      expect(flat(0, 0)[1]).toBeCloseTo(0, 6);
      expect(flat(180, 0)[0]).toBeCloseTo(WIDTH / 2, 6);
      expect(flat(-180, 0)[0]).toBeCloseTo(-WIDTH / 2, 6);
      // North is up
      expect(flat(0, 40)[1]).toBeLessThan(0);
    }
    // Mercator has no poles: beyond its limit every latitude is the limit
    expect(projectionOf('mercator')(0, 90)).toEqual(projectionOf('mercator')(0, 86));
    expect(latitudesOf('mercator')).toEqual([-60, 84]);
    expect(worldBox('equirectangular')).toEqual({
      x: -WIDTH / 2,
      y: -WIDTH / 4,
      width: WIDTH,
      height: WIDTH / 2,
    });
    expect(boxAround([])).toBeNull();
  });

  test('has every shape of the map as a path, with its pieces from the largest', () => {
    const shapes = drawShapes(light, 'equal-earth', 0);
    expect(shapes).toHaveLength(light.shapes.length);
    // (The Vatican is one corner on a sheet of this size: `M272 -1343z`)
    expect(shapes.every(({ path }) => /^M-?\d+ -?\d+[lz]/u.test(path))).toBe(true);
    const japan = shapes.find(({ id }) => id === 'JP');
    expect(japan?.region).toBe('asia');
    expect(japan?.pieces.length).toBe(3);
    expect(japan?.pieces[0]?.size).toBeGreaterThan(japan?.pieces[1]?.size ?? Infinity);
    // Honshu is east of the middle and north of the equator
    expect(japan?.pieces[0]?.middle[0]).toBeGreaterThan(WIDTH / 4);
    expect(japan?.pieces[0]?.middle[1]).toBeLessThan(0);
  });

  test('Russia is whole around the Pacific, and cut at the edge around Greenwich', () => {
    const pieces = (center: number): number =>
      drawShapes(light, 'equal-earth', center).find(({ id }) => id === 'RU')?.pieces.length ?? 0;
    const rings = decodeRings(light.shapes.find(({ id }) => id === 'RU')?.rings ?? '', 2).length;
    expect(pieces(150)).toBe(rings);
    // The mainland and Wrangel Island lie across 180°
    expect(pieces(0)).toBe(rings + 2);
    expect(longitudesOf(light, 'RU')?.[1]).toBeGreaterThan(180);
    expect(longitudesOf(light, 'nowhere')).toBeNull();
  });
});

describe('the frame', () => {
  test('the middle of the map is what is said, else the middle of the focus, else Greenwich', () => {
    expect(centerOf(light, undefined, undefined)).toBe(0);
    expect(centerOf(light, 150, 'europe')).toBe(150);
    expect(centerOf(light, 540, undefined)).toBe(-180);
    expect(centerOf(light, 'JP', undefined)).toBeCloseTo(135.66, 1);
    expect(centerOf(light, 'nowhere', undefined)).toBe(0);
    expect(centerOf(light, undefined, 'europe')).toBe(10);
    expect(centerOf(light, undefined, 'antarctica')).toBe(0);
    // Oceania goes across 180°
    expect(centerOf(light, undefined, 'oceania')).toBe(160);
    expect(centerOf(light, undefined, { west: 170, south: -50, east: -170, north: -30 })).toBe(
      -180,
    );
    expect(centerOf(light, undefined, 'NZ')).toBeGreaterThan(165);
    // Two countries on either side of 180°: the middle is between them, not on the other side
    const pacific = centerOf(light, undefined, ['NZ', 'US']);
    expect(Math.abs(pacific)).toBeGreaterThan(120);
    expect(centerOf(light, undefined, ['nowhere'])).toBe(0);
  });

  test('a focus is a part of the world, codes, or a frame in degrees', () => {
    expect(regionOf('europe')).toBe('europe');
    expect(regionOf('JP')).toBeNull();
    expect(regionOf(undefined)).toBeNull();
    expect(idsOf('JP')).toEqual(['JP']);
    expect(idsOf(['FR', 'DE'])).toEqual(['FR', 'DE']);
    expect(idsOf('europe')).toBeNull();
    expect(idsOf({ west: 0, south: 0, east: 1, north: 1 })).toBeNull();
    expect(idsOf(undefined)).toBeNull();
  });

  test('is the whole world, or what is in focus with a little air around it', () => {
    const shapes = drawShapes(detailed, 'equirectangular', 0);
    const world = worldBox('equirectangular');
    const frame = (focus: Parameters<typeof frameBox>[3], fit: 'all' | 'main' = 'all') =>
      frameBox(shapes, 'equirectangular', 0, focus, fit);
    expect(frame(undefined)).toEqual(world);
    expect(frame('nowhere')).toEqual(world);
    expect(frame({ west: -180, south: -90, east: 180, north: 90 })).toEqual(world);
    const europe = frame('europe');
    expect(europe.width).toBeLessThan(world.width / 4);
    // 25° west to 45° east, and the air
    expect(europe.x).toBeCloseTo((-25 / 360) * WIDTH - europe.width * 0.0385, -1);
    const box = frame({ west: 100, south: 0, east: 300, north: 10 });
    // A frame that would go over the edge of the sheet ends there
    expect(box.x + box.width).toBeLessThan(world.x + world.width + box.width * 0.05);

    // France with French Guiana and Réunion is most of the sheet; its main part is France in Europe
    const [all, main] = [frame('FR'), frame('FR', 'main')];
    expect(all.width).toBeGreaterThan(world.width / 4);
    expect(main.width).toBeLessThan(world.width / 20);
    expect(main.x).toBeGreaterThan((-10 / 360) * WIDTH);
    const usa = shapes.find(({ id }) => id === 'US');
    expect(mainPieces(usa?.pieces ?? []).length).toBeLessThan(usa?.pieces.length ?? 0);
    expect(mainPieces([])).toEqual([]);
  });
});

describe('a map from GeoJSON', () => {
  test('has a shape for each code, from polygons and groups of polygons', () => {
    const ring = [...SQUARE, [10, 10]];
    const map = mapFromGeoJson(
      [
        {
          properties: { code: 'A', label: 'Aland', part: 'europe' },
          geometry: { type: 'Polygon', coordinates: [ring] },
        },
        {
          properties: { code: 'A' },
          geometry: {
            type: 'MultiPolygon',
            coordinates: [
              [ring],
              [
                [
                  [0, 0],
                  [1, 0],
                  [1, 1],
                ],
              ],
            ],
          },
        },
        { properties: { code: 'B' }, geometry: { type: 'Point' } },
        { properties: null, geometry: { type: 'Polygon', coordinates: [ring] } },
        { properties: { code: 'C' }, geometry: { type: 'Polygon', coordinates: [ring] } },
        { properties: { code: 'D' } },
      ],
      {
        source: 'made up',
        id: ({ code }) => (typeof code === 'string' ? code : undefined),
        name: ({ label }) => (typeof label === 'string' ? label : undefined),
        region: ({ part }) => (typeof part === 'string' ? part : undefined),
      },
    );
    expect(map.source).toBe('made up');
    expect(map.precision).toBe(2);
    expect(map.shapes.map(({ id }) => id)).toEqual(['A', 'C']);
    expect(map.shapes[0]?.name).toBe('Aland');
    expect(map.shapes[0]?.region).toBe('europe');
    expect(decodeRings(map.shapes[0]?.rings ?? '', 2)).toHaveLength(3);
    expect(map.shapes[1]).toEqual({ id: 'C', rings: encodeRings([SQUARE], 2) });
    expect(drawShapes(map, 'equirectangular', 0)[1]?.pieces[0]?.box.width).toBeCloseTo(250, 6);
    expect(mapFromGeoJson([], { source: '', id: () => 'x', precision: 3 }).precision).toBe(3);
  });
});
