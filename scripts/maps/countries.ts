/**
 * The states or provinces of one country, from Natural Earth's "Admin 1 – States, Provinces" at
 * 1:10m: the files of `packages/maps/src/data/` that ./countryList.ts lists. The borders are Natural
 * Earth's, with fewer corners.
 */
import { encodeRings } from '../../packages/maps/src/geo/codec';
import type { Country } from './countryList';
import { NAMES } from './countryNames';
import { joinAtSeam } from './seam';
import type { Feature, Ring } from './shapefile';
import { merged, simplified } from './topology';

/** The corners are kept to a thousandth of a degree, about 100 m: a state can fill the frame. */
const PRECISION = 3;

type Shape = { id: string; region: string; names: readonly string[]; rings: Ring[] };

/** The features of each shape: a region of France is several of Natural Earth's departments. */
function partsOf({ from, idOf, regionOf }: Country, features: readonly Feature[]) {
  const parts = new Map<string, { region: string; rings: Ring[][] }>();
  for (const { props, rings } of features) {
    const id = from.includes(props['iso_a2'] ?? '') ? idOf(props) : null;
    if (id === null) continue;
    const part = parts.get(id) ?? { region: regionOf?.(id, props) ?? '', rings: [] };
    part.rings.push(rings);
    parts.set(id, part);
  }
  return parts;
}

function shapesOf(country: Country, features: readonly Feature[]): Shape[] {
  const known = NAMES[country.file]?.names ?? {};
  const parts = partsOf(country, features);
  const [found, named] = [[...parts.keys()].toSorted(), Object.keys(known).toSorted()];
  if (found.join(' ') !== named.join(' '))
    throw new Error(`${country.file} has ${found.join(' ')}, and names for ${named.join(' ')}`);
  const whole = found.map((id) => {
    const { rings = [], region = '' } = parts.get(id) ?? {};
    const outline = rings.length > 1 ? merged(rings.flat()) : rings.flat();
    return { id, region, names: known[id] ?? [], rings: joinAtSeam(outline) };
  });
  const { tolerance } = country;
  const simple = simplified(
    whole.map(({ rings }) => rings),
    { tolerance, smallest: 4 * tolerance ** 2 },
  );
  return whole.map(({ id, region, names }, at) => ({ id, region, names, rings: simple[at] ?? [] }));
}

const quoted = (text: string): string => (text.includes("'") ? `"${text}"` : `'${text}'`);

/** The text of the file of a country. */
export function countryFile(
  country: Country,
  features: readonly Feature[],
  version: string,
): string {
  const { name, about, frame, insets, heading, extra } = country;
  const languages = JSON.stringify(NAMES[country.file]?.languages ?? []).replaceAll('"', "'");
  const shapes = shapesOf(country, features);
  const lines = (isExtra: boolean): string =>
    shapes
      .filter(({ id }) => (extra?.ids.includes(id) ?? false) === isExtra)
      .map(
        (one) =>
          `  ${quoted([one.id, one.region, ...one.names, encodeRings(one.rings, PRECISION)].join(';'))},`,
      )
      .join('\n');
  const second = (): string =>
    extra === undefined
      ? ''
      : `
/**
 * ${extra.about}
 */
export const ${extra.name}: MapData = {
  ...${name},
  shapes: [
    ...${name}.shapes,
    ...shapesOf([
${lines(true)}
    ], ${languages}),
  ],
};
`;
  return `// Written by scripts/mapData.ts from Natural Earth ${version}. Not edited by hand.
import { shapesOf, type MapData } from '../geo/data';

const SHAPES = [
${lines(false)}
];

/**
 * ${about}
 */
export const ${name}: MapData = {
  source: 'Natural Earth ${version} (public domain)',
  precision: ${PRECISION},
  projection: 'conic',
  frame: ${JSON.stringify(frame)},
  ${insets === undefined ? '' : `insets: ${JSON.stringify(insets)},`}
  heading: ${JSON.stringify(heading)},
  shapes: shapesOf(SHAPES, ${languages}),
};
${second()}`;
}
