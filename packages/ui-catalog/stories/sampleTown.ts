/**
 * A town that does not exist, as a map: the stories and the tests ask no tile server for anything. It lies
 * in the Pacific, 2,000 km east of Japan, so that nobody takes it for a real place.
 */
import type { MapStyle } from '@soroe/street-map/preact';

import { range } from './range';

const [LATITUDE, LONGITUDE] = [30, 160];
const DEGREE = 111_195;

/** So many meters to the east and to the north of the station. */
export const at = (east: number, north: number): { latitude: number; longitude: number } => ({
  latitude: LATITUDE + north / DEGREE,
  longitude: LONGITUDE + east / (DEGREE * Math.cos((LATITUDE * Math.PI) / 180)),
});

type Meters = [east: number, north: number];
type Shape = { type: 'Polygon' | 'LineString'; points: Meters[]; kind: string };

const place = ([east, north]: Meters): [number, number] => {
  const { latitude, longitude } = at(east, north);
  return [longitude, latitude];
};

const box = (kind: string, x: number, y: number, width: number, height: number): Shape => ({
  type: 'Polygon',
  kind,
  points: [
    [x, y],
    [x + width, y],
    [x + width, y + height],
    [x, y + height],
    [x, y],
  ],
});
const line = (kind: string, points: Meters[]): Shape => ({ type: 'LineString', kind, points });

/** Streets are this far apart, on a town of so many blocks each way. */
const BLOCK = 130;
const BLOCKS = 14;

/** The same number each time, from 0 to 1. */
const chance = (seed: number): number => {
  const wave = Math.sin(seed * 127.1) * 43_758.5453;
  return wave - Math.floor(wave);
};

const isPark = (column: number, row: number): boolean =>
  column >= -5 && column <= -3 && row >= 1 && row <= 3;
/** The river crosses the town from the north west to the south east. */
const river = (east: number): number => -420 - 90 * Math.sin(east / 420);
const isWet = (north: number, east: number): boolean => Math.abs(north - river(east)) < 95;

function town(): Shape[] {
  const shapes: Shape[] = [];
  const end = BLOCKS * BLOCK;
  const flow = Array.from({ length: 41 }, (_, step): Meters => {
    const east = -2400 + step * 120;
    return [east, river(east)];
  });
  shapes.push(
    line('river', flow),
    box('park', -5 * BLOCK, BLOCK, 3 * BLOCK, 3 * BLOCK),
    box('water', -4.5 * BLOCK, 1.7 * BLOCK, BLOCK, 0.8 * BLOCK),
  );
  range(-BLOCKS, BLOCKS + 1).forEach((index) => {
    const kind = index % 4 === 0 ? 'road' : 'street';
    shapes.push(
      line(kind, [
        [index * BLOCK, -end],
        [index * BLOCK, end],
      ]),
    );
    if (!isWet(index * BLOCK, 0) || kind === 'road')
      shapes.push(
        line(kind, [
          [-end, index * BLOCK],
          [end, index * BLOCK],
        ]),
      );
  });
  shapes.push(
    line('rail', [
      [-2400, 210],
      [-300, 40],
      [300, 25],
      [2400, 260],
    ]),
  );
  range(-BLOCKS, BLOCKS).forEach((column) => {
    range(-BLOCKS, BLOCKS).forEach((row) => {
      if (isPark(column, row)) return;
      range(0, 4).forEach((part) => {
        const seed = column * 97 + row * 13 + part * 7 + 1000;
        const [x, y] = [
          column * BLOCK + 14 + (part % 2) * 54,
          row * BLOCK + 14 + (part > 1 ? 54 : 0),
        ];
        const [width, height] = [26 + chance(seed) * 20, 26 + chance(seed + 0.5) * 20];
        if (chance(seed + 0.25) > 0.12 && !isWet(y + 20, x + 20) && Math.abs(y + 10 - 40) > 45)
          shapes.push(box('building', x, y, width, height));
      });
    });
  });
  shapes.push(box('station', -70, 8, 140, 44));
  return shapes;
}

const DATA = {
  type: 'FeatureCollection',
  features: town().map(({ type, kind, points }) => ({
    type: 'Feature',
    properties: { kind },
    geometry: { type, coordinates: type === 'Polygon' ? [points.map(place)] : points.map(place) },
  })),
};

type Colors = Record<
  'land' | 'water' | 'park' | 'road' | 'edge' | 'street' | 'rail' | 'building' | 'station',
  string
>;

const only = (kind: string): unknown[] => ['==', ['get', 'kind'], kind];
/** As wide as so many meters are, from near to far, and never thinner than `least` pixels. */
const wide = (meters: number, least: number): unknown[] => [
  'interpolate',
  ['exponential', 2],
  ['zoom'],
  12,
  least,
  19,
  meters * 3.9,
];

const area = (kind: string, color: string): object => ({
  id: kind,
  type: 'fill',
  source: 'town',
  filter: only(kind),
  paint: { 'fill-color': color },
});
const way = (id: string, kind: string, color: string, width: unknown[]): object => ({
  id,
  type: 'line',
  source: 'town',
  filter: only(kind),
  layout: { 'line-cap': 'round', 'line-join': 'round' },
  paint: { 'line-color': color, 'line-width': width },
});

const styleOf = (colors: Colors): MapStyle => ({
  credit: { text: 'A made-up town, for this page only' },
  style: {
    version: 8,
    sources: { town: { type: 'geojson', data: DATA } },
    layers: [
      { id: 'land', type: 'background', paint: { 'background-color': colors.land } },
      area('park', colors.park),
      area('water', colors.water),
      way('river', 'river', colors.water, wide(120, 3)),
      way('street', 'street', colors.street, wide(7, 0.6)),
      way('road-edge', 'road', colors.edge, wide(17, 1.6)),
      way('road', 'road', colors.road, wide(14, 1)),
      area('building', colors.building),
      way('rail', 'rail', colors.rail, wide(5, 1)),
      area('station', colors.station),
    ],
  },
});

export const TOWN = styleOf({
  land: '#f3f1ec',
  water: '#a9cfe8',
  park: '#c5e3b8',
  road: '#ffe3a3',
  edge: '#e0bd6d',
  street: '#ffffff',
  rail: '#8a8d94',
  building: '#dcd6cb',
  station: '#b9aee0',
});

export const DARK_TOWN = styleOf({
  land: '#1b1e24',
  water: '#16344a',
  park: '#1e3526',
  road: '#6b5a33',
  edge: '#40371f',
  street: '#343942',
  rail: '#6d7179',
  building: '#272b33',
  station: '#4a4377',
});

/** Places in the town. */
export const SHOPS = [
  { id: 'station', title: 'Station', text: 'Trains every ten minutes', ...at(0, 30) },
  { id: 'bakery', title: 'Bakery', text: 'Open until 7 pm', ...at(330, 260) },
  { id: 'library', title: 'Library', text: 'Closed on Mondays', ...at(-210, -190) },
  { id: 'cafe', title: 'Cafe by the park', text: 'Dogs are welcome', ...at(-330, 400) },
  {
    id: 'bikes',
    title: 'Bike repair',
    text: 'Closed for the holidays',
    color: 'var(--soroe-text-muted)',
    ...at(520, -120),
  },
];
