/**
 * The street map puts pins over a map that another library draws, so its own sums have to be right by
 * themselves: a place has one spot on the flat world and comes back from it; pins that are drawn as one
 * are all still there; and the view of a set of places has them all in sight. A place that is written into
 * a form is the same place when it is read.
 *
 * The expected answers are worked out here in another way: distances between all pairs of pins, one after
 * the other, where the map looks only at the squares around a pin; the published formula of the Mercator
 * projection for the spot of a place (https://wiki.openstreetmap.org/wiki/Slippy_map_tilenames).
 *
 * Not covered: that MapLibre has the same spot for a place, which packages/street-map/tests/browser.test.ts
 * sees in Chrome.
 */
import { expect } from 'bun:test';

import { array, constantFrom, double, integer, record, tuple } from 'fast-check';

import { readPoint, writePoint } from '../../../packages/street-map/src/coordinates';
import { groupsOf, NEAR } from '../../../packages/street-map/src/groups';
import {
  placeIn,
  pointOf,
  viewOf,
  worldOf,
  type GeoPoint,
} from '../../../packages/street-map/src/point';
import { oracle } from '../oracle';

const degrees = (most: number) => double({ min: -most, max: most, noNaN: true });
/** The flat world ends at 85.05 degrees. */
const place = record({ latitude: degrees(85), longitude: degrees(180) });
const anywhere = record({ latitude: degrees(90), longitude: degrees(180) });

oracle({
  law: 'For every place, its spot on the flat world is that of the Mercator projection, and the way back gives the place again',
  authority:
    'docs/ui/street-map.md "Pins": a pin stands at its latitude and longitude; tiles are numbered by the same projection',
  inputs: place,
  edges: [
    { latitude: 0, longitude: 0 },
    { latitude: 85, longitude: 180 },
    { latitude: -85, longitude: -180 },
  ],
  async check(point) {
    const { x, y } = worldOf(point);
    const angle = (point.latitude * Math.PI) / 180;
    expect(x).toBeCloseTo((point.longitude + 180) / 360, 10);
    expect(y).toBeCloseTo((1 - Math.log(Math.tan(angle) + 1 / Math.cos(angle)) / Math.PI) / 2, 10);
    const back = pointOf({ x, y });
    expect(back.latitude).toBeCloseTo(point.latitude, 8);
    // 180 degrees east and west are the same line
    expect(Math.cos(((back.longitude - point.longitude) * Math.PI) / 180)).toBeCloseTo(1, 10);
  },
});

/** Pins in a square of so many pixels at a zoom: some alone, some on the same spot. */
const pinned = tuple(
  array(tuple(integer({ min: 0, max: 400 }), integer({ min: 0, max: 400 })), { maxLength: 60 }),
  integer({ min: 0, max: 19 }),
);

oracle<[[number, number][], number]>({
  law: 'For every set of pins and every zoom, each pin is in exactly one group, a group is no wider than twice the distance, and pins farther apart than all others are alone',
  authority:
    'docs/ui/street-map.md "Many pins": pins closer than 48 pixels to each other are drawn as one, with their number',
  inputs: pinned,
  edges: [
    [[], 3],
    [
      [
        [5, 5],
        [5, 5],
        [5, 5],
      ],
      0,
    ],
    [
      [
        [0, 0],
        [47, 0],
        [94, 0],
      ],
      10,
    ],
    [
      [
        [0, 0],
        [48, 0],
      ],
      10,
    ],
  ],
  async check([pixels, zoom]) {
    const world = 512 * 2 ** zoom;
    const groups = groupsOf(
      pixels.map(([x, y]) => ({ x: 0.3 + x / world, y: 0.3 + y / world })),
      zoom,
    );
    expect(groups.flatMap(({ members }) => members).toSorted((a, b) => a - b)).toEqual(
      pixels.map((_, index) => index),
    );
    expect(new Set(groups.map(({ key }) => key)).size).toBe(groups.length);
    const apart = (a: number, b: number): number => {
      const [[ax, ay], [bx, by]] = [pixels[a] ?? [0, 0], pixels[b] ?? [0, 0]];
      return Math.hypot(ax - bx, ay - by);
    };
    groups.forEach(({ members }) => {
      members.forEach((a) => {
        members.forEach((b) => {
          expect(apart(a, b)).toBeLessThan(2 * NEAR + 0.001);
        });
      });
    });
    pixels.forEach((_pixel, index) => {
      const isAlone = pixels.every(
        (_, other) => other === index || apart(index, other) > NEAR + 0.001,
      );
      if (isAlone)
        expect(groups.find(({ members }) => members.includes(index))?.members).toEqual([index]);
    });
  },
});

oracle<[GeoPoint[], number]>({
  law: 'For every set of places, the view that a map opens with has them all in sight, also across the 180th meridian',
  authority:
    'docs/ui/street-map.md "Where the map opens": without `center`, all the pins are in sight',
  inputs: tuple(array(place, { minLength: 1, maxLength: 12 }), constantFrom(320, 640, 1280)),
  edges: [
    [
      [
        { latitude: 0, longitude: 179 },
        { latitude: 0, longitude: -179 },
      ],
      640,
    ],
    [
      [
        { latitude: 35, longitude: 139 },
        { latitude: 35, longitude: 139 },
      ],
      320,
    ],
    [
      [
        { latitude: 85, longitude: 0 },
        { latitude: -85, longitude: 180 },
      ],
      1280,
    ],
  ],
  async check([places, width]) {
    const size = { width, height: 400 };
    const view = viewOf(places.map(worldOf), { size, padding: 40, maxZoom: 16 });
    if (view === undefined) throw new Error('no view');
    expect(view.zoom).toBeGreaterThanOrEqual(0);
    // The whole world is 512 pixels at zoom 0, and a small map cannot show it all
    if (view.zoom === 0) return;
    places.forEach((at) => {
      const [x, y] = placeIn(worldOf(at), view, size);
      expect(x).toBeGreaterThan(40 - 0.01);
      expect(x).toBeLessThan(width - 40 + 0.01);
      expect(y).toBeGreaterThan(40 - 0.01);
      expect(y).toBeLessThan(400 - 40 + 0.01);
    });
  },
});

oracle({
  law: 'For every place, what the field writes into a form is read as the same place, to 10 cm',
  authority:
    'docs/ui/street-map.md "Asking for a place": the value is sent as `35.6812, 139.7671`, with six decimals',
  inputs: anywhere,
  edges: [
    { latitude: 90, longitude: 180 },
    { latitude: -90, longitude: -180 },
    { latitude: 1e-7, longitude: -1e-9 },
    { latitude: -0, longitude: 0.000001 },
  ],
  async check(point) {
    const text = writePoint(point);
    expect(text).toMatch(/^-?\d{1,2}(?:\.\d{1,6})?, -?\d{1,3}(?:\.\d{1,6})?$/u);
    const read = readPoint(text);
    expect(read?.latitude).toBeCloseTo(point.latitude, 6 - 0.01);
    expect(read?.longitude).toBeCloseTo(point.longitude, 6 - 0.01);
  },
});
