/**
 * MapLibre GL JS (`maplibre-gl`, which the app installs) as the engine of the map. It is loaded when the
 * first map appears, not with the app.
 *
 * Only its painting and its gestures are used. Pins, buttons and credits are the map's own, so its
 * stylesheet is not needed. North stays up and the map stays flat: the pins are placed by that
 * (`placeIn` in point.ts), so a style that would tilt the map or make it a globe does not.
 */
import type { Map as LibreMap, StyleSpecification } from 'maplibre-gl';

import { readCredits } from './credits';
import {
  MapError,
  type MapEngine,
  type MapLabels,
  type MapOpenOptions,
  type MapPicture,
  type OpenMap,
} from './engine';
import { metersBetween, metersPerPixel, type GeoPoint, type MapView } from './point';

/** Loaded when it is first needed, so an app that shows no map does not carry it. */
const maplibreModule = () => import('maplibre-gl');
type MapLibre = Awaited<ReturnType<typeof maplibreModule>>;

export type MaplibreOptions = {
  /**
   * The address of MapLibre's worker script (`maplibre-gl/dist/maplibre-gl-worker.mjs`). Maps drawn from a
   * style need it. Tiles that are pictures do not.
   */
  worker?: string | undefined;
};

/** From the page on. The braces of `{z}/{x}/{y}`, which an address may not have, stay. */
const absolute = (url: string): string =>
  new URL(url, document.baseURI).href.replaceAll('%7B', '{').replaceAll('%7D', '}');

/** Pictures come without the worker. What else a map is made from is cut in it. */
const PICTURES = new Set(['raster', 'image', 'video', 'canvas']);

export function styleOfPicture(picture: MapPicture): StyleSpecification | string {
  if ('style' in picture)
    return typeof picture.style === 'string'
      ? absolute(picture.style)
      : // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the app's own style: MapLibre checks it, and says what is wrong
        (picture.style as StyleSpecification);
  const { tiles, tileSize = 256, minZoom = 0, maxZoom = 19 } = picture;
  const from = typeof tiles === 'string' ? [tiles] : tiles;
  return {
    version: 8,
    sources: {
      tiles: {
        type: 'raster',
        tiles: from.map(absolute),
        tileSize,
        minzoom: minZoom,
        maxzoom: maxZoom,
      },
    },
    layers: [{ id: 'tiles', type: 'raster', source: 'tiles' }],
  };
}

/** The style as this map can show it: flat. */
function flat(style: StyleSpecification): StyleSpecification {
  const { projection: _projection, terrain: _terrain, ...rest } = style;
  return rest;
}
const transformStyle = (_before: unknown, next: StyleSpecification): StyleSpecification =>
  flat(next);

/** MapLibre's names of the words it shows itself. */
const localeOf = (labels: MapLabels): Record<string, string> => ({
  'Map.Title': labels.map,
  'CooperativeGesturesHandler.WindowsHelpText': labels.wheel,
  'CooperativeGesturesHandler.MacHelpText': labels.wheelMac,
  'CooperativeGesturesHandler.MobileHelpText': labels.touch,
});

const viewNow = (map: LibreMap): MapView => {
  const { lat, lng } = map.getCenter().wrap();
  return { center: { latitude: lat, longitude: lng }, zoom: map.getZoom() };
};

/** Further than this many screens, a move does not slide: it would load every tile on the way. */
const FAR = 3;

function isNear(map: LibreMap, to: MapView): boolean {
  const from = viewNow(map);
  const meters = metersBetween(from.center, to.center);
  const wide = metersPerPixel(to.center.latitude, Math.min(from.zoom, to.zoom)) * 1000;
  return meters < wide * FAR && Math.abs(from.zoom - to.zoom) < 6;
}

type Sources = ReturnType<LibreMap['getStyle']>['sources'];

/** Every source of the style; none before there is a style. */
const sourcesOf = (map: LibreMap): Sources =>
  // oxlint-disable-next-line typescript/no-unnecessary-condition -- there is no style until it has arrived
  map.getStyle()?.sources ?? {};

function creditsNow(map: LibreMap): ReturnType<typeof readCredits> {
  return Object.keys(sourcesOf(map)).flatMap((id) => {
    // Of the source and not of the style: the credit may come with the list of its tiles
    const text = map.getSource(id)?.attribution;
    return typeof text === 'string' ? readCredits(text) : [];
  });
}

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : '');

/** Listens to the map, and settles `opened` when its first style is there or never will be. */
function listen(
  lib: MapLibre,
  map: LibreMap,
  options: MapOpenOptions,
  opened: { resolve: () => void; reject: (error: MapError) => void },
): { restyle: () => void } {
  let isStyled = false;
  let hasWorker = true;
  let lost: unknown;
  let named = '';
  let isOpen = false;
  /** A tile has come since the map was last at rest. */
  let hasNewTile = false;
  /** Before the map is there, its opening fails; after that, the map itself does. */
  const fail = (error: MapError): void => {
    if (isOpen) options.onError(error);
    else opened.reject(error);
  };
  const checkWorker = (): void => {
    const cut = Object.values(sourcesOf(map)).some(({ type }) => !PICTURES.has(type));
    if (!hasWorker && isStyled && cut) fail(new MapError('engine', lost));
  };
  map.on('style.load', () => {
    isStyled = true;
    // First: a worker that is missing is a failure of the opening
    checkWorker();
    isOpen = true;
    opened.resolve();
  });
  map.on('error', ({ error }) => {
    if (error instanceof lib.GPUInitializationError) fail(new MapError('webgl', error));
    else if (/worker/iu.test(messageOf(error))) {
      [hasWorker, lost] = [false, error];
      checkWorker();
    } else if (isStyled) options.onGap(error);
    else fail(new MapError('map', error));
  });
  map.on('sourcedata', ({ tile }) => {
    hasNewTile ||= tile !== undefined;
    const credits = creditsNow(map);
    const names = JSON.stringify(credits);
    if (names === named) return;
    named = names;
    options.onCredits(credits);
  });
  // MapLibre paints, and then asks if a tile still fades in. When the fade ends between the two, the tile
  // stays as pale as it was painted: once more, now that every fade is over.
  map.on('idle', () => {
    if (!hasNewTile) return;
    hasNewTile = false;
    map.triggerRepaint();
  });
  map.on('move', (event) => {
    options.onView(viewNow(map), event.originalEvent !== undefined);
  });
  map.on('moveend', options.onRest);
  map.on('click', ({ lngLat }) => {
    const { lat, lng } = lngLat.wrap();
    options.onPress({ latitude: lat, longitude: lng });
  });
  return {
    restyle() {
      isStyled = false;
    },
  };
}

const toCenter = ({ latitude, longitude }: GeoPoint): [number, number] => [longitude, latitude];

function make(lib: MapLibre, container: HTMLElement, options: MapOpenOptions): LibreMap {
  try {
    return new lib.Map({
      container,
      style: styleOfPicture(options.picture),
      transformStyle,
      center: toCenter(options.view.center),
      zoom: options.view.zoom,
      minZoom: options.minZoom,
      maxZoom: options.maxZoom,
      bearing: 0,
      pitch: 0,
      maxPitch: 0,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      attributionControl: false,
      cooperativeGestures: options.polite,
      locale: localeOf(options.labels),
    });
  } catch (error) {
    throw new MapError(error instanceof lib.GPUInitializationError ? 'webgl' : 'map', error);
  }
}

async function load({ worker }: MaplibreOptions): Promise<MapLibre> {
  try {
    const lib = await maplibreModule();
    if (worker !== undefined) lib.setWorkerUrl(absolute(worker));
    return lib;
  } catch (error) {
    throw new MapError('engine', error);
  }
}

function openMap(map: LibreMap, restyle: () => void): OpenMap {
  return {
    move({ center, zoom }, { smooth }) {
      const to = { center: toCenter(center), zoom };
      if (smooth && isNear(map, { center, zoom })) map.easeTo({ ...to, duration: 400 });
      else map.jumpTo(to);
    },
    setPicture(picture) {
      restyle();
      map.setStyle(styleOfPicture(picture), { diff: false, transformStyle });
    },
    setLabels(labels) {
      map.getCanvas().setAttribute('aria-label', labels.map);
    },
    close() {
      map.remove();
    },
  };
}

/** The engine the map uses when it is given none. */
export function maplibreEngine(options: MaplibreOptions = {}): MapEngine {
  return {
    open(container, openOptions) {
      let map: LibreMap | undefined;
      let isCancelled = false;
      const start = async (): Promise<OpenMap> => {
        const lib = await load(options);
        if (isCancelled) throw new MapError('map', new Error('The map was given up'));
        const made = make(lib, container, openOptions);
        map = made;
        made.touchZoomRotate.disableRotation();
        made.keyboard.disableRotation();
        const { promise, resolve, reject } = Promise.withResolvers<undefined>();
        const { restyle } = listen(lib, made, openOptions, {
          resolve: () => {
            resolve(undefined);
          },
          reject,
        });
        await promise;
        return openMap(made, restyle);
      };
      return {
        promise: start(),
        cancel() {
          isCancelled = true;
          map?.remove();
          map = undefined;
        },
      };
    },
  };
}
