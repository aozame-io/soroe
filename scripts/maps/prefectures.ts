/**
 * Japan's 47 prefectures, from Natural Earth's "Admin 1 – States, Provinces" at 1:10m: the shapes of
 * `packages/maps/src/data/japan.ts`. The borders are Natural Earth's, except for eight islands that it
 * counts in the prefecture next to their own (`MOVED`).
 */
import { encodeRings } from '../../packages/maps/src/geo/codec';
import { sizeOf, type Feature, type Ring } from './shapefile';

/** The corners are kept to a thousandth of a degree, about 100 m: a prefecture can fill the frame. */
const PRECISION = 3;

/** A ring smaller than this, in square degrees (about 100 m²), is a leftover of the drawing. */
const DUST = 1e-8;

/**
 * Islands of Kagoshima that Natural Earth 5.1.1 has in Kumamoto (`JP-43`) and Okinawa (`JP-47`), by a
 * place on each. Checked against the Global Map Japan of the Geospatial Information Authority of
 * Japan, which was only compared with, not copied from.
 */
const MOVED: readonly {
  island: string;
  from: string;
  to: string;
  at: readonly [number, number];
}[] = [
  { island: 'Nagashima', from: 'JP-43', to: 'JP-46', at: [130.15, 32.17] },
  { island: 'Shishijima', from: 'JP-43', to: 'JP-46', at: [130.235, 32.28] },
  { island: 'Amami Oshima', from: 'JP-47', to: 'JP-46', at: [129.4, 28.3] },
  { island: 'Kakeromajima', from: 'JP-47', to: 'JP-46', at: [129.25, 28.13] },
  { island: 'Kikaijima', from: 'JP-47', to: 'JP-46', at: [129.97, 28.32] },
  { island: 'Tokunoshima', from: 'JP-47', to: 'JP-46', at: [128.95, 27.8] },
  { island: 'Okinoerabujima', from: 'JP-47', to: 'JP-46', at: [128.6, 27.39] },
  { island: 'Yoronjima', from: 'JP-47', to: 'JP-46', at: [128.43, 27.045] },
];

/** The last code (JIS X 0401, which ISO 3166-2:JP uses) of each of the eight regions, north to south. */
const REGIONS: readonly (readonly [last: number, region: string])[] = [
  [1, 'hokkaido'],
  [7, 'tohoku'],
  [14, 'kanto'],
  [23, 'chubu'],
  [30, 'kinki'],
  [35, 'chugoku'],
  [39, 'shikoku'],
  [47, 'kyushu'],
];

type Prefecture = { id: string; region: string; names: string[]; rings: Ring[] };

/** Whether a place is inside a ring. */
function holds(ring: Ring, [x, y]: readonly [number, number]): boolean {
  let isInside = false;
  ring.forEach(([ax, ay], at) => {
    const [bx, by] = ring.at(at - 1) ?? [ax, ay];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) isInside = !isInside;
  });
  return isInside;
}

/** `Hyōgo Prefecture` as the prefecture writes itself in English: `Hyogo`. */
const english = (name: string): string =>
  name
    .replace(/ Prefecture$/u, '')
    .normalize('NFD')
    .replaceAll(/\p{M}/gu, '');

/** The prefectures in the order of their codes, their largest ring first. */
function prefecturesOf(features: readonly Feature[]): Prefecture[] {
  const found = features
    .filter(({ props }) => props['iso_a2'] === 'JP')
    .map(({ props, rings }): Prefecture => {
      const id = props['iso_3166_2'] ?? '';
      const region = REGIONS.find(([last]) => Number(id.slice(3)) <= last)?.[1] ?? '';
      // Natural Earth's Chinese name of Tokyo is that of the city
      const zh = id === 'JP-13' ? '东京都' : (props['name_zh'] ?? '');
      return {
        id,
        region,
        names: [english(props['name_en'] ?? ''), props['name_ja'] ?? '', zh],
        rings: rings.filter((ring) => sizeOf(ring) > DUST),
      };
    })
    .toSorted((a, b) => (a.id < b.id ? -1 : 1));
  if (found.length !== 47) throw new Error(`${found.length} prefectures`);
  const by = new Map(found.map((one) => [one.id, one]));
  MOVED.forEach(({ island, from, to, at }) => {
    const [source, target] = [by.get(from), by.get(to)];
    const index = source?.rings.findIndex((ring) => holds(ring, at)) ?? -1;
    const [ring] = index === -1 ? [] : (source?.rings.splice(index, 1) ?? []);
    if (ring === undefined || target === undefined)
      throw new Error(
        `${island} is not in ${from}: if Natural Earth moved it, take it out of MOVED`,
      );
    target.rings.push(ring);
  });
  found.forEach(({ rings }) => {
    rings.sort((a, b) => sizeOf(b) - sizeOf(a));
  });
  return found;
}

/**
 * Etorofu, Kunashiri, Shikotan and the Habomai Islands, which Natural Earth has in Sakhalin (Russia
 * controls them, Japan claims them): for the second map in the file, whose Hokkaido has them.
 */
function northernTerritoriesOf(features: readonly Feature[]): Ring[] {
  const sakhalin = features.find(({ props }) => props['iso_3166_2'] === 'RU-SAK');
  const rings = (sakhalin?.rings ?? []).filter((ring) =>
    ring.every(([lon, lat]) => lon < 149 && lat < 45.6),
  );
  if (rings.length !== 7)
    throw new Error(`${rings.length} islands, not the 7 of Natural Earth 5.1.1`);
  return rings.toSorted((a, b) => sizeOf(b) - sizeOf(a));
}

/** The text of `japan.ts`. */
export function japanFile(features: readonly Feature[], version: string): string {
  const [hokkaido, ...others] = prefecturesOf(features).map(
    ({ id, region, names, rings }) =>
      `'${[id, region, ...names, encodeRings(rings, PRECISION)].join(';')}'`,
  );
  return `// Written by scripts/mapData.ts from Natural Earth ${version}. Not edited by hand.
import { shapesOf, type MapData } from '../geo/data';

const HOKKAIDO =
  ${hokkaido};
const OTHERS = [
${others.map((line) => `  ${line},`).join('\n')}
];
const NORTHERN_TERRITORIES =
  '${encodeRings(northernTerritoriesOf(features), PRECISION)}';

/**
 * The 47 prefectures of Japan at 1:10m, by their ISO 3166-2 codes (\`JP-13\`: the number is that of JIS
 * X 0401). Until the app gives a \`focus\`, the islands south of 30° (Okinawa, Amami, Tokara) are in a
 * frame of their own in the Sea of Japan, at the same scale, and the islands of Tokyo south of 30°
 * (Ogasawara and beyond) are outside the frame.
 */
export const japan: MapData = {
  source: 'Natural Earth ${version} (public domain)',
  precision: ${PRECISION},
  frame: { west: 126, south: 30.1, east: 149, north: 45.7 },
  insets: [{ from: { west: 122.8, south: 24, east: 131.5, north: 30.1 }, to: [126, 45.7] }],
  heading: { en: 'Prefecture', ja: '都道府県', zh: '都道府县' },
  shapes: shapesOf([HOKKAIDO, ...OTHERS], ['ja', 'zh']),
};

/**
 * The same map with Etorofu, Kunashiri, Shikotan and the Habomai Islands as a part of Hokkaido, as on
 * maps made in Japan. Russia controls them and Japan claims them; \`japan\` leaves them out.
 */
export const japanWithNorthernTerritories: MapData = {
  ...japan,
  shapes: shapesOf([\`\${HOKKAIDO} \${NORTHERN_TERRITORIES}\`, ...OTHERS], ['ja', 'zh']),
};
`;
}
