/** A map of your own, from GeoJSON: other borders, other areas, or the parts of one country. */
import { encodeRings, type Point } from './codec';
import type { MapData, MapShape } from './data';

type Position = readonly number[];
type Polygon = readonly (readonly Position[])[];

/** A feature of GeoJSON with a `Polygon` or a `MultiPolygon`; anything else is left out. */
export type GeoJsonFeature = {
  properties?: Readonly<Record<string, unknown>> | null;
  geometry?: {
    type: string;
    /** For a `Polygon` its rings, for a `MultiPolygon` the rings of each polygon. */
    coordinates?: Polygon | readonly Polygon[];
  } | null;
};

export type GeoJsonOptions = {
  /** Where the outlines come from: kept in the data, to say so beside the map. */
  source: string;
  /** The code of a feature. A feature without one (`undefined`) is left out. */
  id: (properties: Readonly<Record<string, unknown>>) => string | undefined;
  /** Its name in English, for what `Intl.DisplayNames` has no name for. */
  name?: (properties: Readonly<Record<string, unknown>>) => string | undefined;
  /** The part of the world it is counted in (`europe`), for `only` with a part of the world. */
  region?: (properties: Readonly<Record<string, unknown>>) => string | undefined;
  /** How many decimals of a degree are kept. Left out, 2: about a kilometer. */
  precision?: number;
};

const sizeOf = (ring: readonly Point[]): number => {
  let sum = 0;
  ring.forEach(([x, y], at) => {
    const [nextX, nextY] = ring[(at + 1) % ring.length] ?? [x, y];
    sum += x * nextY - nextX * y;
  });
  return Math.abs(sum);
};

function ringsOf(geometry: GeoJsonFeature['geometry']): Point[][] {
  if (geometry?.type !== 'Polygon' && geometry?.type !== 'MultiPolygon') return [];
  // The rings of a polygon are lists of corners, those of several polygons are one level deeper
  const rings = (geometry.coordinates ?? []).flatMap((part): Position[][] =>
    part.every((corner) => typeof corner[0] === 'number')
      ? [part.filter((corner): corner is Position => typeof corner[0] === 'number')]
      : part.filter((ring): ring is Position[] => typeof ring[0] !== 'number'),
  );
  return rings
    .map((ring) => ring.map(([lon = 0, lat = 0]): Point => [lon, lat]))
    .toSorted((a, b) => sizeOf(b) - sizeOf(a));
}

/**
 * The data of a map from the features of a GeoJSON file (`collection.features`), in longitude and
 * latitude (WGS 84). Features that give the same code become one shape.
 */
export function mapFromGeoJson(
  features: readonly GeoJsonFeature[],
  { source, id, name, region, precision = 2 }: GeoJsonOptions,
): MapData {
  const shapes = new Map<string, MapShape>();
  for (const feature of features) {
    const properties = feature.properties ?? {};
    const own = id(properties);
    const rings = encodeRings(ringsOf(feature.geometry), precision);
    if (own !== undefined && rings !== '') {
      const before = shapes.get(own);
      const [named, counted] = [name?.(properties), region?.(properties)];
      shapes.set(own, {
        ...(named === undefined ? {} : { name: named }),
        ...(counted === undefined ? {} : { region: counted }),
        ...before,
        id: own,
        rings: before === undefined ? rings : `${before.rings} ${rings}`,
      });
    }
  }
  return { source, precision, shapes: [...shapes.values()] };
}
