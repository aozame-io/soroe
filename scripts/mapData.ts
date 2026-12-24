/**
 * Makes the maps that `@soroe/maps` carries, from Natural Earth (public domain,
 * https://www.naturalearthdata.com): `mise run maps:data`. Run it by hand when Natural
 * Earth has a new version; the files it writes (packages/maps/src/data/) are committed.
 *
 * - `light.ts`: the countries at 1:110m. The small countries that scale leaves out are added from
 *   1:50m, so every code is on the map.
 * - `detailed.ts`: the countries at 1:50m.
 * - `japan.ts`: the prefectures of Japan at 1:10m (./maps/prefectures.ts says what is changed there).
 * - `united-states.ts`, `china.ts` and the others of ./maps/countryList.ts: the states or provinces of
 *   one country at 1:10m, with fewer corners (./maps/topology.ts).
 * - `northernTerritories.ts`: the outlines of Etorofu, Kunashiri, Shikotan and the Habomai islands at
 *   1:50m, for `withNorthernTerritories`, which draws them as part of Japan where an app asks for it.
 *
 * Nothing is redrawn: the borders of the countries are Natural Earth's "Admin 0 – Countries", which shows who controls
 * an area (de facto). Three things are changed, none of them a border. The corners are rounded to a
 * hundredth of a degree. Shapes that Natural Earth cuts at 180° (Russia, Fiji, Antarctica) are joined
 * again, because the map can be drawn around any meridian. And each shape gets the code that an app
 * names it by (`idOf` below).
 */
import { mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { encodeRings } from '../packages/maps/src/geo/codec';
import type { MapData, MapShape } from '../packages/maps/src/geo/data';
import { isNorthernTerritory } from '../packages/maps/src/geo/northernTerritories';
import { countryFile } from './maps/countries';
import { COUNTRIES } from './maps/countryList';
import { japanFile } from './maps/prefectures';
import { joinAtSeam } from './maps/seam';
import { readShapefile, sizeOf, type Feature } from './maps/shapefile';

const VERSION = '5.1.1';
const BUCKET = 'https://naturalearth.s3.amazonaws.com';
const PRECISION = 2;
const OUT = join(import.meta.dir, '../packages/maps/src/data');

async function download(scale: '110m' | '50m' | '10m', what: string): Promise<Feature[]> {
  const name = `ne_${scale}_${what}`;
  const dir = join(tmpdir(), `soroe-natural-earth-${VERSION}`, name);
  if (!(await Bun.file(join(dir, `${name}.shp`)).exists())) {
    await mkdir(dir, { recursive: true });
    const response = await fetch(`${BUCKET}/${scale}_cultural/${name}.zip`);
    if (!response.ok) throw new Error(`${name}: ${response.status}`);
    await Bun.write(join(dir, 'all.zip'), response);
    await Bun.$`unzip -q -o all.zip`.cwd(dir);
  }
  const version = await Bun.file(join(dir, `${name}.VERSION.txt`)).text();
  if (version.trim() !== VERSION)
    throw new Error(`${name} is version ${version.trim()}: read what changed, then set VERSION`);
  return readShapefile(join(dir, name));
}

const REGIONS: Record<string, string> = {
  Africa: 'africa',
  Antarctica: 'antarctica',
  Asia: 'asia',
  Europe: 'europe',
  'North America': 'north-america',
  Oceania: 'oceania',
  'South America': 'south-america',
};

/** The continent Natural Earth counts it in; for islands in the open ocean, the region of the UN. */
const regionOf = ({ props }: Feature): string | undefined =>
  REGIONS[props['CONTINENT'] ?? ''] ?? REGIONS[props['REGION_UN'] ?? ''];

/**
 * The code of a feature: ISO 3166-1 alpha-2 as Natural Earth has it (`ISO_A2_EH`, which fills in
 * France, Norway and Kosovo's `XK`, and has `TW` for Taiwan). What has no code of its own there
 * (Northern Cyprus, Somaliland, the Siachen Glacier, and two groups of Australian islands that
 * share `AU`) keeps Natural Earth's three letters (`ADM0_A3`) and its English name.
 */
function idOf(
  { props }: Feature,
  owners: ReadonlyMap<string, string>,
): Pick<MapShape, 'id' | 'name'> {
  const [iso, own] = [props['ISO_A2_EH'] ?? '', props['ADM0_A3'] ?? ''];
  if (/^[A-Z]{2}$/u.test(iso) && owners.get(iso) === own) return { id: iso };
  return { id: own, name: props['NAME_LONG'] ?? own };
}

/** Of the features that give the same ISO code, the largest has it. */
function ownersOf(features: readonly Feature[]): Map<string, string> {
  const best = new Map<string, { own: string; size: number }>();
  for (const feature of features) {
    const iso = feature.props['ISO_A2_EH'] ?? '';
    const size = feature.rings.reduce((sum, ring) => sum + sizeOf(ring), 0);
    if ((best.get(iso)?.size ?? -1) < size)
      best.set(iso, { own: feature.props['ADM0_A3'] ?? '', size });
  }
  return new Map(Array.from(best, ([iso, { own }]) => [iso, own]));
}

function shapeOf(feature: Feature, owners: ReadonlyMap<string, string>, most?: number): MapShape {
  const joined = joinAtSeam(feature.rings).toSorted((a, b) => sizeOf(b) - sizeOf(a));
  const region = regionOf(feature);
  return {
    ...idOf(feature, owners),
    ...(region === undefined ? {} : { region }),
    rings: encodeRings(joined.slice(0, most), PRECISION),
  };
}

const byId = (a: MapShape, b: MapShape): number => (a.id < b.id ? -1 : 1);

function fileOf(name: string, about: string, data: MapData): string {
  const lines = data.shapes.map(
    ({ id, region = '', name: own = '', rings }) => `    '${[id, region, own, rings].join(';')}',`,
  );
  return `// Written by scripts/mapData.ts from Natural Earth ${VERSION}. Not edited by hand.
import { shapesOf, type MapData } from '../geo/data';

/** ${about} */
export const ${name}: MapData = {
  source: '${data.source}',
  precision: ${data.precision},
  shapes: shapesOf([
${lines.join('\n')}
  ]),
};
`;
}

const [small, medium, parts, partsWithLakes] = await Promise.all([
  download('110m', 'admin_0_countries'),
  download('50m', 'admin_0_countries'),
  download('10m', 'admin_1_states_provinces'),
  download('10m', 'admin_1_states_provinces_lakes'),
]);
const owners = ownersOf(medium);
const light = small.map((feature) => shapeOf(feature, owners));
const known = new Set(light.map(({ id }) => id));
// A small country is found by its largest islands; the detailed map has them all
const added = medium
  .map((feature) => shapeOf(feature, owners, 4))
  .filter(({ id }) => !known.has(id));
const northern = (medium.find(({ props }) => props['ADM0_A3'] === 'RUS')?.rings ?? [])
  .filter(isNorthernTerritory)
  .toSorted((a, b) => sizeOf(b) - sizeOf(a));
if (northern.length !== 6)
  throw new Error(`${northern.length} islands in the frame of the Northern Territories, not 6`);
const source = `Natural Earth ${VERSION} (public domain)`;
await Promise.all([
  Bun.write(
    join(OUT, 'northernTerritories.ts'),
    `// Written by scripts/mapData.ts from Natural Earth ${VERSION}. Not edited by hand.

/** Etorofu, Kunashiri, Shikotan and three of the Habomai islands at 1:50m, to two decimals of a degree. */
export const islands =
  '${encodeRings(northern, PRECISION)}';
`,
  ),
  Bun.write(
    join(OUT, 'light.ts'),
    fileOf('light', 'The countries of the world at 1:110m, with the small ones from 1:50m.', {
      source,
      precision: PRECISION,
      shapes: [...light, ...added].toSorted(byId),
    }),
  ),
  ...COUNTRIES.map((country) =>
    Bun.write(
      join(OUT, `${country.name}.ts`),
      countryFile(country, country.hasLakes === true ? partsWithLakes : parts, VERSION),
    ),
  ),
  Bun.write(join(OUT, 'japan.ts'), japanFile(parts, VERSION)),
  Bun.write(
    join(OUT, 'detailed.ts'),
    fileOf('detailed', 'The countries of the world at 1:50m.', {
      source,
      precision: PRECISION,
      shapes: medium.map((feature) => shapeOf(feature, owners)).toSorted(byId),
    }),
  ),
]);
// The files as the formatter of the repository writes them
await Bun.$`bun fmt --no-script ${OUT}`.quiet();
process.stdout.write(
  `light: ${light.length} + ${added.length} shapes, detailed: ${medium.length}\n`,
);
