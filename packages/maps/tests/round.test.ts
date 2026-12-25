/** The round maps, what is in their middle, and the islands northeast of Hokkaido as part of Japan. */
import { describe, expect, test } from 'bun:test';

import { detailed } from '../src/data/detailed';
import { light } from '../src/data/light';
import { decodeRings, encodeRings, type Point } from '../src/geo/codec';
import type { MapData } from '../src/geo/data';
import { withNorthernTerritories } from '../src/geo/northernTerritories';
import { discOf, projectionOf, WIDTH } from '../src/geo/project';
import { placeOnDisc, rimOf } from '../src/geo/round';
import { drawShapes } from '../src/geo/shapes';
import { centerOf, frameBox, tiltOf, worldBox } from '../src/view';

const RADIUS = WIDTH / 4;
const seen = (center: number, tilt: number): string[] =>
  drawShapes(light, 'orthographic', center, tilt)
    .filter(({ path }) => path !== '')
    .map(({ id }) => id);

test('the ovals are as wide as the world, with the middle at 0 and the poles above and below', () => {
  (['mollweide', 'winkel-tripel'] as const).forEach((name) => {
    const flat = projectionOf(name);
    expect(Math.hypot(...flat(0, 0))).toBeCloseTo(0, 6);
    expect(flat(180, 0)[0]).toBeCloseTo(WIDTH / 2, 6);
    expect(flat(-180, 0)[0]).toBeCloseTo(-WIDTH / 2, 6);
    expect(flat(0, 90)[1]).toBeCloseTo(-flat(0, -90)[1], 6);
    expect(flat(0, 40)[1]).toBeLessThan(0);
  });
  // The oval of Mollweide is half as high as it is wide, and its poles are points
  expect(worldBox('mollweide').height).toBeCloseTo(WIDTH / 2, 6);
  expect(projectionOf('mollweide')(180, 90)[0]).toBeCloseTo(0, 6);
});

describe('the globe from outside', () => {
  test('shows the half around the place in its middle, and nothing of the other', () => {
    const [japan, brazil] = [seen(139.7, 35.7), seen(-55, -10)];
    expect(japan).toContain('JP');
    expect(japan).toContain('AU');
    expect(japan).not.toContain('BR');
    expect(brazil).toContain('BR');
    expect(brazil).not.toContain('JP');
    // What lies across the rim ends there
    drawShapes(light, 'orthographic', 139.7, 35.7).forEach(({ pieces }) => {
      pieces.forEach(({ box }) => {
        expect(box.x).toBeGreaterThanOrEqual(-RADIUS - 1);
        expect(box.x + box.width).toBeLessThanOrEqual(RADIUS + 1);
      });
    });
  });

  test('has the pole in its middle when it is asked for', () => {
    const land = drawShapes(light, 'orthographic', 0, -90).find(({ id }) => id === 'AQ');
    expect(Math.hypot(...(land?.pieces[0]?.middle ?? [Infinity, 0]))).toBeLessThan(RADIUS / 10);
    expect(seen(0, 90)).not.toContain('AQ');
  });

  test('its frame is the disc, or what is in focus', () => {
    const { x, y, width, height } = worldBox('orthographic');
    expect([x, y, height]).toEqual([-width / 2, -width / 2, width]);
    // With a little air for the line around it
    expect(width).toBeGreaterThan(2 * RADIUS);
    expect(width).toBeLessThan(2.03 * RADIUS);
    expect(discOf('orthographic')?.reach).toBe(90);
    expect(discOf('equal-earth')).toBeUndefined();
    expect(rimOf('orthographic')).toMatch(/^M-2250 0a2250 2250 /u);
    const shapes = drawShapes(light, 'orthographic', 10, 53);
    const frame = frameBox(shapes, 'orthographic', 10, 'europe', 'all', 53);
    expect(frame.width).toBeLessThan(RADIUS * 1.3);
    expect(frame.x).toBeLessThan(0);
    expect(frame.x + frame.width).toBeGreaterThan(0);
  });
});

describe('the whole world on a disc', () => {
  test('a shape around the place opposite the middle goes on to the rim', () => {
    // Around the north pole, Antarctica is the edge of the world
    const land = drawShapes(light, 'azimuthal-equidistant', 0, 90).find(({ id }) => id === 'AQ');
    const [largest] = land?.pieces ?? [];
    expect(land?.path.startsWith(rimOf('azimuthal-equidistant'))).toBe(true);
    expect(largest?.box.width).toBe(WIDTH);
    // Its middle is on the land, not on the pole across the world
    const middle = Math.hypot(...(largest?.middle ?? [0, 0]));
    expect(middle).toBeGreaterThan(((180 - 30) / 180) * (WIDTH / 2));
    expect(middle).toBeLessThan(WIDTH / 2);
  });

  test('has every shape of the map', () => {
    const shapes = drawShapes(light, 'azimuthal-equidistant', 139.7, 35.7);
    expect(shapes.every(({ path }) => path !== '')).toBe(true);
  });

  test('a ring without corners, or on a map that is not round, is not drawn', () => {
    const ring: Point[] = [
      [0, 0],
      [1, 0],
      [1, 1],
    ];
    expect(placeOnDisc([], 'orthographic', 0, 0)).toBeNull();
    expect(placeOnDisc(ring, 'equal-earth', 0, 0)).toBeNull();
    expect(placeOnDisc(ring, 'orthographic', 180, 0)).toBeNull();
    expect(placeOnDisc(ring, 'orthographic', 0, 0)?.isOutside).toBe(false);
  });
});

describe('the middle of a round map', () => {
  test('is the place or the country that is said, else the middle of the focus, else the equator', () => {
    expect(centerOf(light, [139.7, 35.7], undefined)).toBe(139.7);
    expect(tiltOf(light, [139.7, 35.7], undefined)).toBe(35.7);
    expect(tiltOf(light, [0, 120], undefined)).toBe(90);
    expect(tiltOf(light, [0, Number.NaN], undefined)).toBe(0);
    expect(tiltOf(light, 150, 'europe')).toBe(0);
    expect(tiltOf(light, 'JP', undefined)).toBeCloseTo(36.5, 0);
    expect(tiltOf(light, 'AQ', undefined)).toBe(-90);
    expect(tiltOf(light, 'nowhere', undefined)).toBe(0);
    expect(tiltOf(light, undefined, undefined)).toBe(0);
    expect(tiltOf(light, undefined, 'europe')).toBe(53);
    expect(tiltOf(light, undefined, 'antarctica')).toBe(-90);
    expect(tiltOf(light, undefined, { west: 0, south: 60, east: 360, north: 90 })).toBe(90);
    expect(tiltOf(light, undefined, ['FI', 'ZA'])).toBeCloseTo(17.6, 0);
  });
});

describe('the Northern Territories as part of Japan', () => {
  const ringsOf = (map: MapData, id: string): Point[][] =>
    decodeRings(map.shapes.find((shape) => shape.id === id)?.rings ?? '', map.precision);

  test('the islands go from Russia to Japan on the detailed map, and nothing else changes', () => {
    const map = withNorthernTerritories(detailed);
    expect(ringsOf(map, 'JP')).toHaveLength(ringsOf(detailed, 'JP').length + 6);
    expect(ringsOf(map, 'RU')).toHaveLength(ringsOf(detailed, 'RU').length - 6);
    // They are the same outlines
    const gone = ringsOf(detailed, 'RU').map((ring) => encodeRings([ring], 2));
    ringsOf(map, 'JP')
      .slice(-6)
      .forEach((ring) => {
        expect(gone).toContain(encodeRings([ring], 2));
      });
    const others = ({ shapes }: MapData): MapData['shapes'] =>
      shapes.filter(({ id }) => id !== 'JP' && id !== 'RU');
    expect(others(map)).toEqual(others(detailed));
    expect(map.shapes.map(({ id }) => id)).toEqual(detailed.shapes.map(({ id }) => id));
    // Urup, the next island, stays
    expect(
      ringsOf(map, 'RU').some((ring) =>
        ring.every(([lon, lat]) => lon > 149.4 && lon < 151 && lat > 45.5 && lat < 46.5),
      ),
    ).toBe(true);
    // Doing it twice is doing it once
    expect(withNorthernTerritories(map)).toEqual(map);
  });

  test('the light map, which has none of them, gets them', () => {
    const map = withNorthernTerritories(light);
    expect(ringsOf(map, 'JP')).toHaveLength(ringsOf(light, 'JP').length + 6);
    expect(ringsOf(map, 'RU')).toEqual(ringsOf(light, 'RU'));
  });

  test('a map without Japan stays as it is', () => {
    const map: MapData = { source: '', precision: 2, shapes: [{ id: 'A', rings: '' }] };
    expect(withNorthernTerritories(map)).toBe(map);
  });
});
