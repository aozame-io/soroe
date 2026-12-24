/** A map of someone's own, from GeoJSON whose parts come in any order. */
import { describe, expect, test } from 'bun:test';

import { mapFromGeoJson } from '../src/geo/geoJson';
import { latitudesIn, longitudesOf } from '../src/geo/shapes';
import { centerOf } from '../src/view';

describe('a shape written as several features', () => {
  const box = (west: number, south: number, size: number): number[][] => [
    [west, south],
    [west + size, south],
    [west + size, south + size],
    [west, south + size],
  ];
  const island = box(150, 20, 1);
  const mainland = box(130, 30, 10);
  const of = (...outlines: number[][][]) =>
    mapFromGeoJson(
      outlines.map((outline) => ({
        properties: { code: 'A' },
        geometry: { type: 'Polygon', coordinates: [outline] },
      })),
      { source: 'made up', id: () => 'A' },
    );

  test('has the middle of its largest part, in whatever order they come', () => {
    expect(longitudesOf(of(island, mainland), 'A')).toEqual([130, 140]);
    expect(longitudesOf(of(mainland, island), 'A')).toEqual([130, 140]);
    expect(latitudesIn(of(island, mainland), 'A')).toEqual([30, 40]);
    expect(centerOf(of(island, mainland), undefined, 'A')).toBe(135);
    expect(centerOf(of(mainland, island), 'A', undefined)).toBe(135);
  });

  test('a small island across the 180th meridian is not taken for the largest part', () => {
    const across = [
      [179.5, -17],
      [-179.5, -17],
      [-179.5, -16],
      [179.5, -16],
    ];
    const main = box(177, -19, 2);
    expect(longitudesOf(of(across, main), 'A')).toEqual([177, 179]);
    expect(longitudesOf(of(main, across), 'A')).toEqual([177, 179]);
  });
});
