/** Where a place is on the flat map, and which view shows a set of places. */
import { describe, expect, test } from 'bun:test';

import {
  boundsOf,
  isPoint,
  metersBetween,
  metersPerPixel,
  placeIn,
  pointOf,
  shifted,
  viewOf,
  worldOf,
  type GeoPoint,
} from '../src/point';

const TOKYO = { latitude: 35.6812, longitude: 139.7671 };
const OSAKA = { latitude: 34.7025, longitude: 135.4959 };
const SIZE = { width: 800, height: 400 };

test('what is no place on the earth is told apart', () => {
  expect(isPoint(TOKYO)).toBe(true);
  expect(isPoint({ latitude: 90, longitude: -180 })).toBe(true);
  expect(isPoint({ latitude: Number.NaN, longitude: 0 })).toBe(false);
  expect(isPoint({ latitude: 90.1, longitude: 0 })).toBe(false);
  expect(isPoint({ latitude: 0, longitude: 181 })).toBe(false);
  // Data without a type: the text would become a place in a sum
  expect(isPoint(JSON.parse('{"latitude":"35","longitude":null}') as GeoPoint)).toBe(false);
});

test('the flat world has its middle at 0, 0 and its ends near the poles', () => {
  expect(worldOf({ latitude: 0, longitude: 0 })).toEqual({ x: 0.5, y: 0.5 });
  expect(worldOf({ latitude: 0, longitude: 180 }).x).toBe(1);
  // The square ends at 85.05 degrees; a pole would be infinitely far
  expect(worldOf({ latitude: 90, longitude: 0 }).y).toBeCloseTo(0, 6);
  expect(worldOf({ latitude: -90, longitude: 0 }).y).toBeCloseTo(1, 6);
  // The number of the tile with Tokyo station at zoom 16, as OpenStreetMap numbers it
  const { x, y } = worldOf(TOKYO);
  expect([Math.floor(x * 2 ** 16), Math.floor(y * 2 ** 16)]).toEqual([58_211, 25_806]);
});

test('meters are those of the earth', () => {
  // 1 degree of latitude
  expect(metersBetween({ latitude: 0, longitude: 0 }, { latitude: 1, longitude: 0 })).toBeCloseTo(
    111_195,
    -1,
  );
  expect(metersBetween(TOKYO, OSAKA) / 1000).toBeCloseTo(403, -1);
  expect(metersBetween(TOKYO, TOKYO)).toBe(0);
  expect(metersPerPixel(0, 0)).toBeCloseTo(78_184, 0);
  expect(metersPerPixel(60, 0) / metersPerPixel(0, 0)).toBeCloseTo(0.5, 6);
});

describe('a view', () => {
  const view = { center: TOKYO, zoom: 10 };

  test('has its middle in the middle, and moves by pixels', () => {
    expect(placeIn(worldOf(TOKYO), view, SIZE)).toEqual([400, 200]);
    const [x, y] = placeIn(worldOf(TOKYO), shifted(view, 100, -30), SIZE);
    expect(x).toBeCloseTo(300, 6);
    expect(y).toBeCloseTo(230, 6);
  });

  test('sees a place beyond the 180th meridian where it is, beside it', () => {
    const fiji = { center: { latitude: -17, longitude: 179.9 }, zoom: 8 };
    const [x] = placeIn(worldOf({ latitude: -17, longitude: -179.9 }), fiji, SIZE);
    // 0.2 degrees to the right, not 359.8 to the left
    expect(x).toBeCloseTo(400 + (0.2 / 360) * 512 * 2 ** 8, 6);
    const { west, east } = boundsOf(fiji, SIZE);
    expect(west).toBeGreaterThan(178);
    expect(east).toBeLessThan(-178);
  });

  test('has edges, and all of the world when that is narrower', () => {
    const { north, south, east, west } = boundsOf(view, SIZE);
    expect(north).toBeGreaterThan(TOKYO.latitude);
    expect(south).toBeLessThan(TOKYO.latitude);
    expect(east - west).toBeCloseTo((800 / (512 * 2 ** 10)) * 360, 6);
    expect(boundsOf({ ...view, zoom: 0 }, SIZE)).toMatchObject({ west: -180, east: 180 });
  });
});

describe('the view of a set of places', () => {
  const fit = { size: SIZE, padding: 50, maxZoom: 16 };

  test('has them all in it, as near as it can', () => {
    const view = viewOf([TOKYO, OSAKA].map(worldOf), fit);
    if (view === undefined) throw new Error('no view');
    const [left] = placeIn(worldOf(OSAKA), view, SIZE);
    const [right] = placeIn(worldOf(TOKYO), view, SIZE);
    expect(left).toBeCloseTo(50, 6);
    expect(right).toBeCloseTo(750, 6);
  });

  test('goes over the 180th meridian when that is the shorter way', () => {
    const places = [
      { latitude: -17, longitude: 178 },
      { latitude: -17, longitude: -178 },
    ];
    const view = viewOf(places.map(worldOf), fit);
    expect(Math.abs(view?.center.longitude ?? 0)).toBeCloseTo(180, 6);
    expect(view?.zoom).toBeGreaterThan(6);
  });

  test('is a street for one place, and nothing for none', () => {
    const view = viewOf([worldOf(TOKYO)], fit);
    expect(view?.zoom).toBe(16);
    expect(view?.center.latitude).toBeCloseTo(TOKYO.latitude, 6);
    expect(viewOf([], fit)).toBeUndefined();
    // A map that is not on the page yet has no size
    expect(
      viewOf([TOKYO, OSAKA].map(worldOf), { ...fit, size: { width: 0, height: 0 } })?.zoom,
    ).toBe(0);
  });
});

test('there and back is the same place', () => {
  const back = pointOf(worldOf(TOKYO));
  expect(back.latitude).toBeCloseTo(TOKYO.latitude, 9);
  expect(back.longitude).toBeCloseTo(TOKYO.longitude, 9);
});
