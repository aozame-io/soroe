/**
 * What the projections of `@soroe/maps` promise in docs/ui/maps.md, for every place on the globe.
 *
 *   azimuthal-equidistant around Tokyo: Paris is 97° away on the globe  → 97/180 of the radius
 *   equal-earth, mollweide, conic: a small box at 60°N                  → as large as the same area at 0°
 *   a box on a round map: a place inside the box                 → inside its outline on the disc
 *
 * The expected answers do not follow the code: distances and directions come from the haversine
 * formula and the bearing on a sphere, areas from the area of a box on a sphere, and whether a place is
 * in a box from its longitude and latitude.
 *
 * Not covered: `winkel-tripel`, which keeps nothing exactly (packages/maps/tests has its frame).
 */
import { expect } from 'bun:test';

import { constantFrom, integer, tuple } from 'fast-check';

import type { Point } from '../../../packages/maps/src/geo/codec';
import { discOf, projectionOf, WIDTH } from '../../../packages/maps/src/geo/project';
import { placeOnDisc } from '../../../packages/maps/src/geo/round';
import { oracle } from '../oracle';

const RAD = Math.PI / 180;
type Pair = [number, number];
const lon = integer({ min: -180, max: 180 });
const lat = integer({ min: -90, max: 90 });

/** The angle between two places, in degrees (haversine). */
function apart([lonA, latA]: readonly number[], [lonB, latB]: readonly number[]): number {
  const [a = 0, b = 0, c = 0, d = 0] = [lonA, latA, lonB, latB];
  const up = Math.sin(((d - b) * RAD) / 2) ** 2;
  const across = Math.sin(((c - a) * RAD) / 2) ** 2;
  const part = up + Math.cos(b * RAD) * Math.cos(d * RAD) * across;
  return (2 * Math.asin(Math.min(1, Math.sqrt(part)))) / RAD;
}

oracle({
  law: 'For every middle and every place, the distance and the direction on the disc are those on the globe',
  authority:
    'docs/ui/maps.md "How the globe is laid flat": azimuthal-equidistant keeps distances and directions from the middle',
  inputs: tuple(tuple(lon, lat), tuple(lon, lat)),
  edges: [
    [
      [139, 35],
      [2, 48],
    ],
    [
      [0, 0],
      [0, 0],
    ],
    [
      [0, 0],
      [180, 0],
    ],
    [
      [0, 90],
      [50, -89],
    ],
    [
      [-70, -90],
      [20, 10],
    ],
    [
      [179, 10],
      [-179, 10],
    ],
  ] satisfies [Pair, Pair][],
  check: async ([middle, place]: [Pair, Pair]) => {
    const [x, y] = projectionOf('azimuthal-equidistant', middle[1])(place[0] - middle[0], place[1]);
    const far = apart(middle, place);
    // Half a unit of the sheet, which is 9000 wide: the outlines are rounded to whole units
    expect(Math.abs(Math.hypot(x, y) - (far / 180) * (WIDTH / 2))).toBeLessThan(0.5);
    // Beside the middle and opposite it, and from a pole, there is no one direction
    if (far < 2 || far > 178 || Math.abs(middle[1]) === 90) return;
    const turn = (place[0] - middle[0]) * RAD;
    const [from, to] = [middle[1] * RAD, place[1] * RAD];
    const bearing = Math.atan2(
      Math.sin(turn) * Math.cos(to),
      Math.cos(from) * Math.sin(to) - Math.sin(from) * Math.cos(to) * Math.cos(turn),
    );
    const off = Math.atan2(x, -y) - bearing;
    expect(Math.abs(Math.atan2(Math.sin(off), Math.cos(off)))).toBeLessThan(0.001);
  },
});

type EqualArea = ['equal-earth' | 'mollweide' | 'conic', number, number];

/** The area of a small box on the sheet, by the shoelace formula. */
function areaOf(corners: readonly (readonly [number, number])[]): number {
  let twice = 0;
  for (const [at, [x, y]] of corners.entries()) {
    const [nextX, nextY] = corners[(at + 1) % corners.length] ?? [x, y];
    twice += x * nextY - nextX * y;
  }
  return Math.abs(twice) / 2;
}

oracle({
  law: 'For every small box, its area on an equal-area map is its share of the area of the globe',
  authority:
    'docs/ui/maps.md "How the globe is laid flat": equal-earth, mollweide and conic keep areas',
  inputs: tuple(
    constantFrom('equal-earth' as const, 'mollweide' as const, 'conic' as const),
    integer({ min: -179, max: 178 }),
    integer({ min: -88, max: 87 }),
  ),
  edges: [
    ['equal-earth', 0, 0],
    ['equal-earth', 178, 87],
    ['mollweide', 0, 0],
    ['mollweide', -179, -88],
    ['mollweide', 178, 87],
    ['conic', 0, 0],
    ['conic', -179, -88],
    ['conic', 178, 87],
  ] satisfies EqualArea[],
  check: async ([name, west, south]: EqualArea) => {
    const flat = projectionOf(name);
    const share = (box: number, low: number, high: number): number =>
      (box / 360) * ((Math.sin(high * RAD) - Math.sin(low * RAD)) / 2);
    const boxAt = (x: number, y: number): number =>
      areaOf([flat(x, y), flat(x + 1, y), flat(x + 1, y + 1), flat(x, y + 1)]);
    const ratio = boxAt(west, south) / share(1, south, south + 1);
    const atEquator = boxAt(0, 0) / share(1, 0, 1);
    expect(Math.abs(ratio / atEquator - 1)).toBeLessThan(0.01);
  },
});

/** Is the place inside the ring? (even-odd) */
function isIn(ring: readonly (readonly [number, number])[], x: number, y: number): boolean {
  let result = false;
  for (const [at, [ax, ay]] of ring.entries()) {
    const [bx, by] = ring[(at + 1) % ring.length] ?? [ax, ay];
    if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) result = !result;
  }
  return result;
}

type Probe = [
  'orthographic' | 'azimuthal-equidistant',
  Pair,
  [west: number, south: number, across: number, up: number],
  Pair,
];

const wrapped = (x: number): number => ((((x + 180) % 360) + 360) % 360) - 180;

oracle({
  law: 'For every box and every middle, a place on a round map is in the outline of the box if it is in the box',
  authority:
    'docs/ui/maps.md "The globe": a country across the rim is drawn up to the rim, and one around the opposite place goes on to it',
  inputs: tuple(
    constantFrom('orthographic' as const, 'azimuthal-equidistant' as const),
    tuple(lon, lat),
    tuple(
      integer({ min: -180, max: 179 }),
      integer({ min: -85, max: 40 }),
      integer({ min: 2, max: 170 }),
      integer({ min: 2, max: 44 }),
    ),
    // A place in the middle of a degree, so that it is not on a side of the box
    tuple(integer({ min: -180, max: 179 }), integer({ min: -88, max: 87 })),
  ),
  edges: [
    // The box is around the place opposite the middle
    ['azimuthal-equidistant', [0, 0], [170, -10, 20, 20], [175, 5]],
    ['azimuthal-equidistant', [0, 0], [170, -10, 20, 20], [100, 5]],
    ['azimuthal-equidistant', [140, 36], [-50, -40, 20, 10], [-41, -36]],
    // The opposite place is on a side and on a corner of the box
    ['azimuthal-equidistant', [0, 0], [-180, -10, 20, 20], [-175, 5]],
    ['azimuthal-equidistant', [0, 0], [-180, 0, 20, 20], [175, 5]],
    // Across the rim of the globe, around the opposite place, and behind it
    ['orthographic', [0, 0], [60, -10, 60, 20], [80, 5]],
    ['orthographic', [0, 0], [95, -10, 170, 20], [80, 5]],
    ['orthographic', [0, 0], [80, -10, 170, 20], [85, 5]],
    ['orthographic', [0, 90], [0, 40, 170, 44], [20, 60]],
  ] satisfies Probe[],
  check: async ([name, middle, [west, south, across, up], [probeX, probeY]]: Probe) => {
    const [x, y] = [probeX + 0.5, probeY + 0.5];
    const disc = discOf(name);
    if (disc === undefined) throw new Error(`${name} is not round`);
    // The outline is a line of short sides: a place right at the rim or behind the globe is not asked
    if (apart(middle, [x, y]) > disc.reach - 2) return;
    // Its long sides are written with a corner every 10°, as a side of 180° or more has no one direction
    const steps = Math.ceil(across / 10);
    const side = Array.from({ length: steps + 1 }, (_, at) => west + (across * at) / steps);
    const ring = [
      ...side.map((edge): Point => [wrapped(edge), south]),
      ...side.toReversed().map((edge): Point => [wrapped(edge), south + up]),
    ];
    const placed = placeOnDisc(ring, name, middle[0], middle[1]);
    const [flatX, flatY] = projectionOf(name, middle[1])(x - middle[0], y);
    const inOutline = placed !== null && isIn(placed.corners, flatX, flatY) !== placed.isOutside;
    const inBox = (((x - west) % 360) + 360) % 360 < across && y > south && y < south + up;
    expect(inOutline).toBe(inBox);
  },
});
