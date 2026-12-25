/**
 * MapLibre as the engine of the map (src/maplibre.ts), with a stand-in for the library: what it is asked
 * for, and what its events mean. That the real one does the same is seen in Chrome by browser.test.ts.
 */
import { beforeEach, describe, expect, mock, test } from 'bun:test';

import { setupDom } from '../../../tests/dom';
import { MapError, type MapCredit, type MapOpenOptions } from '../src/engine';

setupDom();

class GPUInitializationError extends Error {
  override name = 'GPUInitializationError';
}
type Handler = (event: Record<string, unknown>) => void;

let made: FakeLibre[] = [];
let fails: Error | undefined;
let workers: string[] = [];

/** Has what the engine uses of MapLibre's `Map`. */
class FakeLibre {
  readonly handlers = new Map<string, Handler[]>();
  readonly canvas = document.createElement('canvas');
  readonly calls: unknown[][] = [];
  sources: Record<string, { type: string; attribution?: string }> = { tiles: { type: 'raster' } };
  center = { lat: 35, lng: 139 };
  isRemoved = false;
  touchZoomRotate = { disableRotation: () => this.calls.push(['touch']) };
  keyboard = { disableRotation: () => this.calls.push(['keys']) };

  readonly options: Record<string, unknown>;

  constructor(options: Record<string, unknown>) {
    this.options = options;
    if (fails !== undefined) throw fails;
    made.push(this);
  }
  on(name: string, handler: Handler): void {
    this.handlers.set(name, [...(this.handlers.get(name) ?? []), handler]);
  }
  fire(name: string, event: Record<string, unknown> = {}): void {
    (this.handlers.get(name) ?? []).forEach((handler) => {
      handler(event);
    });
  }
  getStyle = () => ({ sources: this.sources });
  getSource = (id: string) => this.sources[id];
  getCenter = () => ({ wrap: () => this.center });
  getZoom = () => 10;
  getCanvas = () => this.canvas;
  easeTo = (to: unknown): void => void this.calls.push(['easeTo', to]);
  jumpTo = (to: unknown): void => void this.calls.push(['jumpTo', to]);
  setStyle = (...style: unknown[]): void => void this.calls.push(['setStyle', ...style]);
  triggerRepaint = (): void => void this.calls.push(['triggerRepaint']);
  remove = (): void => {
    this.isRemoved = true;
  };
}

await mock.module('maplibre-gl', () => ({
  Map: FakeLibre,
  GPUInitializationError,
  setWorkerUrl: (url: string) => workers.push(url),
}));
const { maplibreEngine, styleOfPicture } = await import('../src/maplibre');

beforeEach(() => {
  [made, fails, workers] = [[], undefined, []];
});

const LABELS = { map: 'Map', wheel: 'Ctrl', wheelMac: '⌘', touch: 'Two fingers' };
const TILES = { tiles: 'https://tiles.example/{z}/{x}/{y}.png' };

function start(options: Partial<MapOpenOptions> = {}, worker?: string) {
  const told = {
    onView: mock(),
    onRest: mock(),
    onPress: mock(),
    onCredits: mock<(credits: MapCredit[]) => void>(),
    onError: mock<(error: MapError) => void>(),
    onGap: mock(),
  };
  const opening = maplibreEngine({ worker }).open(document.createElement('div'), {
    picture: TILES,
    view: { center: { latitude: 35, longitude: 139 }, zoom: 10 },
    minZoom: 0,
    maxZoom: 19,
    polite: false,
    labels: LABELS,
    ...told,
    ...options,
  });
  return { ...told, opening };
}

async function libre(): Promise<FakeLibre> {
  // oxlint-disable-next-line no-restricted-syntax, no-await-in-loop -- the library is imported first
  while (made.length === 0) await Bun.sleep(1);
  const [map] = made;
  if (map === undefined) throw new Error('no map');
  return map;
}

async function opened(options: Partial<MapOpenOptions> = {}) {
  const started = start(options);
  const map = await libre();
  map.fire('style.load');
  return { ...started, map, open: await started.opening.promise };
}

const kindOf = async (promise: Promise<unknown>): Promise<string> => {
  try {
    await promise;
    return 'opened';
  } catch (error) {
    return error instanceof MapError ? error.kind : `not a MapError: ${String(error)}`;
  }
};

describe('what the map is drawn from', () => {
  test('tiles become a style with one layer', () => {
    expect(
      styleOfPicture({ tiles: ['/a/{z}/{x}/{y}.png', TILES.tiles], tileSize: 512, maxZoom: 14 }),
    ).toEqual({
      version: 8,
      sources: {
        tiles: {
          type: 'raster',
          tiles: ['http://localhost:6006/a/{z}/{x}/{y}.png', TILES.tiles],
          tileSize: 512,
          minzoom: 0,
          maxzoom: 14,
        },
      },
      layers: [{ id: 'tiles', type: 'raster', source: 'tiles' }],
    });
    expect(styleOfPicture(TILES)).toMatchObject({
      sources: { tiles: { tileSize: 256, maxzoom: 19 } },
    });
  });

  test('a style is its address or itself', () => {
    expect(styleOfPicture({ style: '/style.json' })).toBe('http://localhost:6006/style.json');
    const style = { version: 8 };
    expect(styleOfPicture({ style })).toBe(style as never);
  });

  test('a style that would tilt the map or make it round is laid flat', async () => {
    const { map } = await opened();
    const transform = map.options['transformStyle'] as (a: unknown, b: object) => object;
    const round = {
      version: 8,
      projection: { type: 'globe' },
      terrain: { source: 'x' },
      layers: [],
    };
    expect(transform(undefined, round)).toEqual({ version: 8, layers: [] });
    expect(map.options).toMatchObject({
      maxPitch: 0,
      bearing: 0,
      dragRotate: false,
      attributionControl: false,
    });
    expect(map.calls).toEqual([['touch'], ['keys']]);
  });
});

describe('what it tells', () => {
  test('where it is, who moved it, and where it was pressed', async () => {
    const { map, onView, onRest, onPress } = await opened();
    map.fire('move', {});
    expect(onView).toHaveBeenLastCalledWith(
      { center: { latitude: 35, longitude: 139 }, zoom: 10 },
      false,
    );
    map.fire('move', { originalEvent: {} });
    expect(onView.mock.lastCall?.[1]).toBe(true);
    map.fire('moveend');
    expect(onRest).toHaveBeenCalledTimes(1);
    map.fire('click', { lngLat: { wrap: () => ({ lat: 1, lng: 2 }) } });
    expect(onPress).toHaveBeenLastCalledWith({ latitude: 1, longitude: 2 });
  });

  test('at rest after new tiles it paints once more, and then no more', async () => {
    const { map } = await opened();
    const repaints = () => map.calls.flat().filter((name) => name === 'triggerRepaint').length;
    map.fire('sourcedata');
    map.fire('idle');
    expect(repaints()).toBe(0);
    map.fire('sourcedata', { tile: {} });
    ['idle', 'idle'].forEach((event) => map.fire(event));
    expect(repaints()).toBe(1);
  });

  test('whom its sources name, when that changes', async () => {
    const { map, onCredits } = await opened();
    map.fire('sourcedata');
    map.fire('sourcedata');
    expect(onCredits.mock.calls).toEqual([[[]]]);
    map.sources = { a: { type: 'vector', attribution: '© <a href="https://a.example/">A</a>' } };
    map.fire('sourcedata');
    expect(onCredits).toHaveBeenLastCalledWith([{ text: '© A', href: 'https://a.example/' }]);
  });
});

describe('what goes wrong', () => {
  const worker = new Error('Worker failed to load. Check that the worker URL is correct.');

  test('the browser has no WebGL', async () => {
    fails = new GPUInitializationError('no context');
    expect(await kindOf(start().opening.promise)).toBe('webgl');
    fails = new Error('a wrong option');
    expect(await kindOf(start().opening.promise)).toBe('map');
  });

  test('the style does not come', async () => {
    const { opening, onError } = start();
    const map = await libre();
    map.fire('error', { error: new Error('404') });
    expect(await kindOf(opening.promise)).toBe('map');
    expect(onError).toHaveBeenCalledTimes(0);
  });

  test('a tile does not come: the map stays', async () => {
    const { map, onGap, onError } = await opened();
    map.fire('error', { error: new Error('500') });
    expect(onGap).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledTimes(0);
  });

  test('without the worker, pictures are shown and a style is not', async () => {
    const pictures = await opened();
    pictures.map.fire('error', { error: worker });
    expect(pictures.onError).toHaveBeenCalledTimes(0);
    expect(pictures.onGap).toHaveBeenCalledTimes(0);

    made = [];
    const { opening } = start();
    const map = await libre();
    map.sources = { a: { type: 'vector' } };
    map.fire('error', { error: worker });
    map.fire('style.load');
    expect(await kindOf(opening.promise)).toBe('engine');

    made = [];
    const late = await opened();
    late.map.sources = { a: { type: 'geojson' } };
    late.map.fire('error', { error: worker });
    expect(late.onError.mock.lastCall?.[0].kind).toBe('engine');
  });

  test('WebGL is lost for good while the map is there', async () => {
    const { map, onError } = await opened();
    map.fire('error', { error: new GPUInitializationError('lost') });
    expect(onError.mock.lastCall?.[0].kind).toBe('webgl');
  });
});

describe('what it is asked to do', () => {
  test('a move slides when it is near, and jumps when it is far', async () => {
    const { map, open } = await opened();
    map.calls.length = 0;
    open.move({ center: { latitude: 35.1, longitude: 139 }, zoom: 11 }, { smooth: true });
    open.move({ center: { latitude: 35.1, longitude: 139 }, zoom: 11 }, { smooth: false });
    open.move({ center: { latitude: -35, longitude: 0 }, zoom: 11 }, { smooth: true });
    expect(map.calls).toEqual([
      ['easeTo', { center: [139, 35.1], zoom: 11, duration: 400 }],
      ['jumpTo', { center: [139, 35.1], zoom: 11 }],
      ['jumpTo', { center: [0, -35], zoom: 11 }],
    ]);
  });

  test('another map, other words, and the end', async () => {
    const { map, open, onGap } = await opened();
    open.setPicture({ style: '/dark.json' });
    expect(map.calls.at(-1)?.slice(0, 2)).toEqual(['setStyle', 'http://localhost:6006/dark.json']);
    expect(onGap).toHaveBeenCalledTimes(0);
    open.setLabels({ ...LABELS, map: '地図' });
    expect(map.canvas.getAttribute('aria-label')).toBe('地図');
    open.close();
    expect(map.isRemoved).toBe(true);
  });

  test('the worker is taken from where the app serves it', async () => {
    start({}, '/maplibre/worker.mjs');
    await libre();
    expect(workers).toEqual(['http://localhost:6006/maplibre/worker.mjs']);
  });

  test('a map that was given up is not made, or is taken away', async () => {
    const early = start();
    early.opening.cancel();
    expect(await kindOf(early.opening.promise)).toBe('map');
    expect(made).toHaveLength(0);
    const late = await opened();
    late.opening.cancel();
    expect(late.map.isRemoved).toBe(true);
  });
});
