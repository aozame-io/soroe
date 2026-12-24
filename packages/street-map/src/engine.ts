/**
 * What the map asks of what paints it. The map itself knows nothing of tiles or WebGL: `maplibre.ts` is
 * this for MapLibre GL JS, and the tests have one that paints nothing.
 */
import type { GeoPoint, MapView } from './point';

/** Whom the map data is from, which its licence asks to be named on the map. */
export type MapCredit = { text: string; href?: string };

/** Tiles that are pictures: `{ tiles: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png' }`. */
export type MapTiles = {
  /** The address of the tiles, with `{z}`, `{x}` and `{y}` in it; several when the same tiles are at each. */
  tiles: string | readonly string[];
  /** Whom to name on the map. Left out, `© OpenStreetMap`. */
  credit?: MapCredit | readonly MapCredit[];
  /** How large a tile is on the screen, in CSS pixels: 256. */
  tileSize?: number;
  /** The smallest `{z}` there is: 0. */
  minZoom?: number;
  /** The largest `{z}` there is: 19. Nearer than that, its tiles are drawn larger. */
  maxZoom?: number;
};

/** A map of lines, areas and texts, drawn as a style of MapLibre says. */
export type MapStyle = {
  /** The address of the style, or the style itself. Keep the same object while the map is the same. */
  style: string | object;
  /** Whom to name beside those the style names itself. If nobody is named, `© OpenStreetMap` is. */
  credit?: MapCredit | readonly MapCredit[];
};

/** What the map is drawn from. */
export type MapPicture = MapTiles | MapStyle;

/**
 * Why there is no map. `webgl`: the browser cannot paint one. `engine`: MapLibre or its worker could not
 * be loaded. `map`: the style could not be read.
 */
export type MapErrorKind = 'webgl' | 'engine' | 'map';

/** A failure with what the map tells about it. `cause` is the error as the engine threw it. */
export class MapError extends Error {
  readonly kind: MapErrorKind;

  constructor(kind: MapErrorKind, cause: unknown) {
    super(cause instanceof Error ? cause.message : String(cause), { cause });
    this.name = 'MapError';
    this.kind = kind;
  }
}

/** The names of what the engine puts on the page. */
export type MapLabels = {
  /** The name of the map for screen readers. */
  map: string;
  /** Said on a `polite` map, when the wheel or one finger was used. */
  wheel: string;
  wheelMac: string;
  touch: string;
};

export type MapOpenOptions = {
  picture: MapPicture;
  view: MapView;
  minZoom: number;
  maxZoom: number;
  /** The wheel and one finger move the page, not the map. */
  polite: boolean;
  labels: MapLabels;
  /** Told at every step of a move. `byHand`: a person did it, not the app. */
  onView: (view: MapView, byHand: boolean) => void;
  /** A move came to its end. */
  onRest: () => void;
  /** The map was pressed there, beside the pins. */
  onPress: (point: GeoPoint) => void;
  /** Whom the map data itself names, once that is known. */
  onCredits: (credits: MapCredit[]) => void;
  /** The map can be painted no more. */
  onError: (error: MapError) => void;
  /** A part of the map did not arrive; the rest is there. */
  onGap: (error: unknown) => void;
};

/** A map that is on the page. */
export type OpenMap = {
  move: (view: MapView, how: { smooth: boolean }) => void;
  setPicture: (picture: MapPicture) => void;
  setLabels: (labels: MapLabels) => void;
  close: () => void;
};

export type MapEngine = {
  /** Opens a map in an empty element. The promise is rejected with a `MapError`. */
  open: (
    container: HTMLElement,
    options: MapOpenOptions,
  ) => { promise: Promise<OpenMap>; cancel: () => void };
};
