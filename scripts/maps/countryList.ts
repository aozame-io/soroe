/**
 * The countries whose states or provinces `@soroe/maps` carries, and what is particular to each. To
 * add one: look whether Natural Earth is good enough there (below), then an entry here, its names in ./countryNames.ts, the checks in
 * packages/maps/tests/countries.test.ts, and its import in packages/maps (package.json).
 *
 * Natural Earth is not equally good everywhere. Compare the area of each shape with the official one
 * first. South Korea is not here for that reason: Gwangju has a quarter of its area, Busan two fifths,
 * Daegu half, and nine islands of Incheon and Busan are in the province next to their own.
 */
import type { MapData } from '../../packages/maps/src/geo/data';

export type Country = {
  /** The name an app imports it by: `@soroe/maps/united-states`. */
  file: string;
  /** The name of the map, and of its file in packages/maps/src/data. */
  name: string;
  /** The comment over it. */
  about: string;
  /** Natural Earth's codes of the countries whose shapes are read (`iso_a2`). */
  from: readonly string[];
  /** From the shapes with the lakes cut out, where a lake is a border (the Great Lakes). */
  hasLakes?: boolean;
  /**
   * The code of the shape that a feature is a part of, by its attributes: several features with one
   * code become one shape. `null` leaves the feature out.
   */
  idOf: (props: Record<string, string>) => string | null;
  /** The part of the country a shape is counted in, for `focus`. */
  regionOf?: (id: string, props: Record<string, string>) => string;
  /** How far, in degrees, the simplified line may be from Natural Earth's. */
  tolerance: number;
  /** Shapes of a second map in the same file, which has them too. */
  extra?: { name: string; ids: readonly string[]; about: string };
} & Pick<MapData, 'frame' | 'insets' | 'heading'>;

const slug = (text: string): string => text.toLowerCase().replaceAll(/[^a-z]+/gu, '-');
const isoOf = (props: Record<string, string>): string | null => props['iso_3166_2'] ?? null;

/**
 * The nine regions of England by Natural Earth's names, and the codes of the Office for National
 * Statistics for them. ISO 3166-2 has no code for these.
 */
const ENGLAND: Record<string, string> = {
  'North East': 'E12000001',
  'North West': 'E12000002',
  'Yorkshire and the Humber': 'E12000003',
  'East Midlands': 'E12000004',
  'West Midlands': 'E12000005',
  East: 'E12000006',
  'Greater London': 'E12000007',
  'South East': 'E12000008',
  'South West': 'E12000009',
};
const REST_OF_UK: Record<string, string> = {
  'Highlands and Islands': 'S92000003',
  'North Eastern': 'S92000003',
  Eastern: 'S92000003',
  'South Western': 'S92000003',
  'East Wales': 'W92000004',
  'West Wales and the Valleys': 'W92000004',
  'Northern Ireland': 'N92000002',
};

/** The regions of France since 2016, by Natural Earth's names. */
const FRANCE: Record<string, string> = {
  'Auvergne-Rhône-Alpes': 'FR-ARA',
  'Bourgogne-Franche-Comté': 'FR-BFC',
  Bretagne: 'FR-BRE',
  'Centre-Val de Loire': 'FR-CVL',
  Corse: 'FR-20R',
  'Grand Est': 'FR-GES',
  'Hauts-de-France': 'FR-HDF',
  'Île-de-France': 'FR-IDF',
  Normandie: 'FR-NOR',
  'Nouvelle-Aquitaine': 'FR-NAQ',
  Occitanie: 'FR-OCC',
  'Pays de la Loire': 'FR-PDL',
  "Provence-Alpes-Côte-d'Azur": 'FR-PAC',
  Guadeloupe: 'FR-971',
  Martinique: 'FR-972',
  'Guyane française': 'FR-973',
  Réunion: 'FR-974',
  Mayotte: 'FR-976',
};

export const COUNTRIES: readonly Country[] = [
  {
    file: 'united-states',
    name: 'unitedStates',
    about: `The 50 states of the United States and the District of Columbia, by their ISO 3166-2 codes
 * (\`US-CA\`). Until the app gives a \`focus\`, Alaska and Hawaii are in frames of their own in the
 * south-west, Alaska at about a third of the scale. Puerto Rico and the other territories are not on
 * the map: they have country codes of their own.`,
    from: ['US'],
    hasLakes: true,
    idOf: isoOf,
    regionOf: (_, props) => slug(props['region'] ?? ''),
    tolerance: 0.012,
    frame: { west: -120, south: 23.6, east: -72, north: 48.4 },
    insets: [
      {
        from: { west: 172, south: 51, east: -129.5, north: 71.6 },
        to: [-118.6, 29.4],
        scale: 0.3,
      },
      {
        from: { west: -160.5, south: 18.7, east: -154.6, north: 22.4 },
        to: [-105, 26.3],
        scale: 1,
      },
    ],
    heading: { en: 'State', ja: '州', zh: '州' },
  },
  {
    file: 'china',
    name: 'china',
    about: `The 31 provinces, autonomous regions and municipalities of the mainland of China, Hong Kong and
 * Macau, by their ISO 3166-2 codes (\`CN-GD\`). Borders are drawn by who controls an area; Taiwan is
 * not on this map. The islands of the South China Sea are too small for it.`,
    from: ['CN', 'HK', 'MO', 'TW'],
    idOf: (props) => {
      const code = props['iso_a2'];
      if (code !== 'CN') return `CN-${code}`;
      // The Paracel Islands, which have no code: too small to be drawn
      return props['iso_3166_2'] === 'CN-X01~' ? null : isoOf(props);
    },
    regionOf: (id, props) => {
      if (id === 'CN-HK' || id === 'CN-MO') return 'south-central-china';
      if (id === 'CN-TW') return 'east-china';
      // Natural Earth leaves it empty for Fujian
      return slug(props['region'] === '' ? 'East China' : (props['region'] ?? ''));
    },
    tolerance: 0.012,
    extra: {
      name: 'chinaWithTaiwan',
      ids: ['CN-TW'],
      about: `The same map with Taiwan (\`CN-TW\`), as on maps made in the People's Republic of China, which
 * claims it and does not control it; \`china\` leaves it out.`,
    },
    frame: { west: 79, south: 18, east: 129.4, north: 52 },
    heading: { en: 'Province', ja: '省', zh: '省份' },
  },
  {
    file: 'united-kingdom',
    name: 'unitedKingdom',
    about: `The nine regions of England, Scotland, Wales and Northern Ireland, by the codes of the Office for
 * National Statistics (\`E12000007\` is London). \`focus="england"\` is the nine regions.`,
    from: ['GB'],
    idOf: (props) => {
      const region = props['region'] ?? '';
      return ENGLAND[region] ?? REST_OF_UK[region] ?? `no code for ${region}`;
    },
    regionOf: (id) => (id.startsWith('E') ? 'england' : ''),
    tolerance: 0.004,
    frame: { west: -8.2, south: 49.9, east: 1.8, north: 60.9 },
    heading: { en: 'Nation or region', ja: '地域', zh: '地区' },
  },
  {
    file: 'france',
    name: 'france',
    about: `The 18 regions of France, by their ISO 3166-2 codes (\`FR-IDF\`). Until the app gives a \`focus\`, the
 * five overseas regions are in frames of their own in the west, each at a scale of its own.
 * \`focus="metropolitan"\` is the 13 regions in Europe.`,
    from: ['FR'],
    idOf: (props) => FRANCE[props['region'] ?? ''] ?? `no code for ${props['region']}`,
    regionOf: (id) => (id.startsWith('FR-97') ? 'overseas' : 'metropolitan'),
    tolerance: 0.004,
    frame: { west: -7.7, south: 41.3, east: 10, north: 51 },
    insets: [
      {
        from: { west: -61.92, south: 15.75, east: -60.92, north: 16.59 },
        to: [-7.9, 50.2],
        scale: 1.79,
      },
      {
        from: { west: -61.41, south: 14.31, east: -60.63, north: 14.97 },
        to: [-7.59, 48.41],
        scale: 2.27,
      },
      {
        from: { west: -55.46, south: 1.95, east: -50.84, north: 5.95 },
        to: [-7.3, 46.62],
        scale: 0.38,
      },
      {
        from: { west: 55.09, south: -21.48, east: 55.97, north: -20.76 },
        to: [-7.03, 44.84],
        scale: 2.08,
      },
      {
        from: { west: 44.82, south: -13.11, east: 45.48, north: -12.55 },
        to: [-6.78, 43.05],
        scale: 2.68,
      },
    ],
    heading: { en: 'Region', ja: '地域圏', zh: '大区', fr: 'Région' },
  },
  {
    file: 'germany',
    name: 'germany',
    about: `The 16 states of Germany, by their ISO 3166-2 codes (\`DE-BY\`).`,
    from: ['DE'],
    idOf: isoOf,
    tolerance: 0.004,
    frame: { west: 5.8, south: 47.2, east: 15.1, north: 55.1 },
    heading: { en: 'State', ja: '州', zh: '州', de: 'Bundesland' },
  },
];
