/**
 * The map as an app gets it from npm, bundled as an app would and opened in a real Chrome, with the real
 * MapLibre: what is painted, what a person can do with it, and that all three frameworks do the same.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import { warmChrome } from '../../../tests/chrome';
import { FRAMEWORKS, sampleApp, type SampleApp } from './sampleApp';

warmChrome();

/** One orange pixel, which MapLibre stretches over the whole tile. */
const TILE = Uint8Array.fromBase64(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4MM0GAAQ8AcPrMsukAAAAAElFTkSuQmCC',
);
/** The color of that pixel, as it is once the tile has faded in. */
const ORANGE = '240,150,60';

let app: SampleApp;
let view: Bun.WebView;

beforeAll(async () => {
  app = await sampleApp(TILE);
  const path = process.env['BUN_CHROME_PATH'];
  const argv = process.getuid?.() === 0 ? ['--no-sandbox'] : [];
  view = new Bun.WebView({
    backend:
      path === undefined || path === ''
        ? { type: 'chrome', url: false, argv }
        : { type: 'chrome', url: false, path, argv },
    width: 900,
    height: 600,
  });
}, 180_000);
afterAll(async () => {
  view.close();
  await app.stop();
});

/** What the page says about itself, once `ready` is true there. */
async function seen<T>(ready: string, value = ready): Promise<T> {
  // oxlint-disable-next-line no-restricted-syntax -- asks again until the page has got there
  for (let tries = 0; tries < 160; tries += 1) {
    // oxlint-disable-next-line no-await-in-loop -- as above
    if (await view.evaluate<boolean>(`Boolean(${ready})`)) return view.evaluate<T>(value);
    // oxlint-disable-next-line no-await-in-loop -- as above
    await Bun.sleep(50);
  }
  throw new Error(
    `never true in the page: ${ready}\n${await view.evaluate<string>('document.body.innerText')}`,
  );
}

const open = (framework: string, query: string): Promise<void> =>
  view.navigate(`${app.url}${framework}.html?${query}`);
const named = (name: string): string => `document.querySelector('[aria-label="${name}"]')`;
const PINS = `[...document.querySelectorAll('[data-pin]')].map((pin) => pin.getAttribute('aria-label')).join()`;
/** The map is there, and nothing is said over it: not that it is on its way, nor that it failed. */
const READY = `document.querySelector('canvas') && document.querySelector('p[role="status"]')?.textContent === ''`;

/** How many colors a strip across the middle of the map has: an empty map has one. */
async function painted(): Promise<string[]> {
  const shot = await view.screenshot({ encoding: 'base64' });
  return view.evaluate<string[]>(`(async () => {
    const blob = await (await fetch('data:image/png;base64,${shot}')).blob();
    const picture = await createImageBitmap(blob);
    const box = document.querySelector('canvas').getBoundingClientRect();
    const page = new OffscreenCanvas(picture.width, picture.height).getContext('2d');
    page.drawImage(picture, 0, 0);
    const { data } = page.getImageData(box.left + 200, box.top + 60, 300, 1);
    const colors = new Set();
    for (let i = 0; i < data.length; i += 4) colors.add(data.slice(i, i + 3).join());
    return [...colors];
  })()`);
}
async function paints(isRight: (colors: string[]) => boolean): Promise<string[]> {
  // oxlint-disable-next-line no-restricted-syntax -- looks again until the map is painted
  for (let tries = 0; tries < 60; tries += 1) {
    // oxlint-disable-next-line no-await-in-loop -- as above
    const colors = await painted();
    if (isRight(colors)) return colors;
    // oxlint-disable-next-line no-await-in-loop -- as above
    await Bun.sleep(100);
  }
  return painted();
}

describe.each(FRAMEWORKS)('%s', (framework) => {
  test('paints a style, with its pins in sight, and asks nobody but the app', async () => {
    app.asked.length = 0;
    await open(framework, 'map=town');
    await seen(READY);
    const colors = await paints((seenColors) => seenColors.length > 2);
    expect(colors.length).toBeGreaterThan(2);
    expect(await view.evaluate<string>(PINS)).toBe('Bakery,Station,Library');
    expect(app.asked).toContain('/maplibre/maplibre-gl-worker.mjs');
    // Every address the page asked for is its own server's
    const others = await view.evaluate<string[]>(
      `performance.getEntriesByType('resource').map(({ name }) => name).filter((name) => /^https?:/.test(name) && !name.startsWith(location.origin))`,
    );
    expect(others).toEqual([]);
  }, 40_000);

  test('paints tiles, and names OpenStreetMap over them', async () => {
    await open(framework, 'map=tiles');
    await seen(READY);
    expect(
      await paints(([color, ...rest]) => rest.length === 0 && color !== '255,255,255'),
    ).toHaveLength(1);
    const credit = `document.querySelector('a[href="https://www.openstreetmap.org/copyright"]')`;
    // Nothing lies over it
    expect(
      await view.evaluate<boolean>(
        `(() => { const { left, top, width, height } = ${credit}.getBoundingClientRect(); return document.elementFromPoint(left + width / 2, top + height / 2) === ${credit}; })()`,
      ),
    ).toBe(true);
  }, 40_000);

  test('where painting is slow, tiles do not stay half faded in', async () => {
    await open(framework, 'map=tiles&slow');
    await seen(READY);
    expect(await paints(([color, ...rest]) => rest.length === 0 && color === ORANGE)).toEqual([
      ORANGE,
    ]);
  }, 40_000);

  test('a pin opens its bubble, all in sight, and Escape gives the keyboard back', async () => {
    await open(framework, 'map=tiles');
    await seen(READY);
    await view.evaluate(`${named('Bakery')}.click()`);
    expect(await seen<string>(`document.querySelector('[role="dialog"]')`, 'window.told.pin')).toBe(
      'Bakery',
    );
    await seen(`document.activeElement === document.querySelector('[role="dialog"]')`);
    await seen(`(() => {
      const bubble = document.querySelector('[role="dialog"]').getBoundingClientRect();
      const map = document.querySelector('canvas').getBoundingClientRect();
      return bubble.top >= map.top && bubble.right <= map.right;
    })()`);
    await view.press('Escape');
    await seen(`document.activeElement === ${named('Bakery')}`);
  }, 40_000);

  test('the map goes with the buttons, the keyboard and a press', async () => {
    await open(framework, 'map=tiles');
    await seen(READY);
    const zoom = await seen<number>('window.told.view', 'window.told.view.zoom');
    await view.evaluate(`${named('Zoom in')}.click()`);
    expect(await seen<number>(`window.told.view.zoom > ${zoom}`, 'window.told.view.zoom')).toBe(
      Math.round(zoom + 1),
    );
    const west = await view.evaluate<number>('window.told.view.center.longitude');
    await view.evaluate(`document.querySelector('canvas').focus()`);
    await view.press('ArrowRight');
    await seen(`window.told.view.center.longitude > ${west}`);
    await view.click(300, 100);
    const point = await seen<{ latitude: number }>('window.told.point');
    expect(point.latitude).toBeCloseTo(30, 1);
  }, 40_000);

  test('a place is chosen with a press, and the map stays where it is', async () => {
    await open(framework, 'field&map=tiles');
    const pin = await seen<number>(
      named('Chosen place'),
      `${named('Chosen place')}.getBoundingClientRect().left`,
    );
    await seen(READY);
    const at = await view.evaluate<{ x: number; y: number }>(
      `(() => { const { left, top, width, height } = document.querySelector('canvas').getBoundingClientRect(); return { x: Math.round(left + width / 2 + 120), y: Math.round(top + height / 2) }; })()`,
    );
    await view.click(at.x, at.y);
    const value = await seen<{ longitude: number }>('window.told.value');
    expect(value.longitude).toBeGreaterThan(160);
    expect(
      (await seen<number>(
        `${named('Chosen place')}.getBoundingClientRect().left !== ${pin}`,
        `${named('Chosen place')}.getBoundingClientRect().left`,
      )) - pin,
    ).toBeCloseTo(120, -1);
    expect(await view.evaluate<string>(`document.querySelector('[name="place"]').value`)).toBe(
      await view.evaluate<string>(
        `[window.told.value.latitude, window.told.value.longitude].join(', ')`,
      ),
    );
  }, 40_000);

  test('without its map it says so, and has the places to read', async () => {
    await open(framework, 'map=missing');
    expect(await seen<string>('window.told.error')).toBe('map');
    expect(
      await seen<number>(
        `document.querySelectorAll('li button').length`,
        `document.querySelectorAll('li button').length`,
      ),
    ).toBe(3);
  }, 40_000);
});

/** What a server sends: the frame of the map, whom it is from, and its styles where no bundler puts them. */
test.each([
  ['react', `import { renderToString } from 'react-dom/server';`, 'renderToString'],
  ['hono', '', 'String'],
])(
  'on a server with %s',
  async (framework, setup, render) => {
    const script = join(app.dir, `server-${framework}.tsx`);
    await Bun.write(
      script,
      `/** @jsxRuntime automatic */
/** @jsxImportSource ${framework === 'hono' ? 'hono/jsx' : framework} */
import { StreetMap, StreetMapStyles } from '@soroe/street-map/${framework}';
${setup}
const pins = [{ id: 'a', title: 'Station', latitude: 1, longitude: 2 }];
console.log(${render}(<div><StreetMapStyles /><StreetMap label="Shops" map={{ tiles: '/{z}/{x}/{y}.png' }} pins={pins} /></div>));`,
    );
    const html = await Bun.$`bun ${script}`.cwd(app.dir).text();
    expect(html).toContain('aria-label="Shops"');
    expect(html).toContain('OpenStreetMap');
    expect(html.includes('<style')).toBe(framework === 'hono');
  },
  30_000,
);

test('without its worker a style cannot be drawn, and the app is told', async () => {
  await open('react', 'map=town&noworker');
  expect(await seen<string>('window.told.error')).toBe('engine');
}, 40_000);

/*
 * Pins often come from people the app does not know. Neither their number nor how they lie may stop the
 * page: 50,000 are drawn as a few dozen marks.
 */
test('50,000 pins are a few marks, and the page goes on', async () => {
  await open('react', 'map=tiles&pins=50000');
  await seen(READY);
  const marks = await view.evaluate<number>(`document.querySelectorAll('[data-pin]').length`);
  expect(marks).toBeGreaterThan(5);
  expect(marks).toBeLessThan(300);
  await view.evaluate(`${named('List of places')}.click()`);
  expect(
    await seen<number>(
      `document.querySelectorAll('li button').length`,
      `document.querySelectorAll('li button').length`,
    ),
  ).toBeLessThan(60);
}, 60_000);
