/** The islands northeast of Hokkaido as part of Japan, for an app that draws them so. */
import { islands } from '../data/northernTerritories';
import { decodeRings, encodeRings, type Point } from './codec';
import type { MapData } from './data';

/** The precision that `islands` is written with. */
const PRECISION = 2;

/** Does the whole ring lie between Hokkaido and Urup: on Etorofu, Kunashiri, Shikotan or the Habomai islands? */
export const isNorthernTerritory = (ring: readonly Point[]): boolean =>
  ring.every(([lon, lat]) => lon > 145.38 && lon < 149.1 && lat > 43.3 && lat < 45.58);

/**
 * The map with Etorofu, Kunashiri, Shikotan and the Habomai islands drawn as part of Japan (`JP`), as
 * maps made in Japan have them. Where the map has them as part of Russia (`RU`), they are taken from
 * there. Nothing else changes. It works on `light`, on `detailed` and on a map of your own that has
 * a shape with the code `JP`.
 */
export function withNorthernTerritories(map: MapData): MapData {
  if (!map.shapes.some(({ id }) => id === 'JP')) return map;
  const own = decodeRings(islands, PRECISION);
  return {
    ...map,
    shapes: map.shapes.map((shape) => {
      if (shape.id !== 'JP' && shape.id !== 'RU') return shape;
      const rest = decodeRings(shape.rings, map.precision).filter(
        (ring) => !isNorthernTerritory(ring),
      );
      const rings = shape.id === 'JP' ? [...rest, ...own] : rest;
      return { ...shape, rings: encodeRings(rings, map.precision) };
    }),
  };
}
