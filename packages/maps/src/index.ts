/**
 * A map of the world in the look of Soroe UI, for Preact, React and hono/jsx. One source; `build.ts`
 * compiles it for each.
 */
export { decodeRings, encodeRings, type Point } from './geo/codec';
export type { MapData, MapShape } from './geo/data';
export { mapFromGeoJson, type GeoJsonFeature, type GeoJsonOptions } from './geo/geoJson';
export { withNorthernTerritories } from './geo/northernTerritories';
export type { MapProjection } from './geo/project';
export { MapStyles, type MapStylesProps } from './mapStyles';
export type { MapCategory, MapColor, MapFormat, MapRow } from './paint';
export type { WorldMapProps } from './props';
export type { MapBox, MapFocus, MapPlace, MapRegion } from './view';
export { WorldMap } from './worldMap';
