/** The map as it is drawn, over an engine that paints nothing. */
import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test';

import { all, clear, draw, named, one } from '../../../tests/stage';
import type { MapPin, StreetMapProps } from '../src/index';
import { fakeMap } from './fakeMap';
import { isTaken, key, lib, names, press, settle, SHOPS, show, texts, TILES } from './mapStage';

afterEach(clear);
const STATION = { title: 'Station', latitude: 35.68, longitude: 139.76 };
const { StyleTag } = await import('../src/styleTag');

describe('a map', () => {
  test('shows all its pins, names OpenStreetMap, and loads only what the app names', async () => {
    const { opened } = await show();
    expect(one('section').getAttribute('aria-label')).toBe('Our shops');
    expect(opened).toHaveLength(1);
    expect(opened[0]?.picture).toBe(TILES);
    expect(names('[data-pin]')).toEqual(['Park', 'Station', 'Harbour']);
    expect(one('[aria-label="Map data from"] a').getAttribute('href')).toBe(
      'https://www.openstreetmap.org/copyright',
    );
    // In sight: the outermost ones keep away from the edge
    const [x = 0, y = 0] = named('Park').style.translate.split(' ').map(Number.parseFloat);
    expect(x).toBeGreaterThanOrEqual(56);
    expect(y).toBeGreaterThanOrEqual(56);
    expect(named('Harbour').style.getPropertyValue('--pin')).toBe('var(--soroe-danger)');
  });

  test('a pin that is no place on the earth is left out', async () => {
    const broken = { id: 'x', title: 'Nowhere', latitude: Number.NaN, longitude: 0 };
    await show({ pins: [broken, ...SHOPS], list: 'open' });
    expect(names('[data-pin]')).not.toContain('Nowhere');
    expect(texts('li button')).toEqual(['Station', 'Park', 'Harbour']);
  });

  test('its pins keep their place at every step of a move', async () => {
    const fake = await show();
    const { center, zoom } = fake.view;
    const before = Number.parseFloat(named('Park').style.translate);
    fake.now().onView({ center: { ...center, longitude: center.longitude + 0.01 }, zoom }, true);
    const moved = before - Number.parseFloat(named('Park').style.translate);
    expect(moved).toBeCloseTo((0.01 / 360) * 512 * 2 ** zoom, 1);
  });

  test('pins that come later are shown too, until a person moved the map', async () => {
    const fake = await show({ pins: [] });
    expect(fake.now().view.zoom).toBe(0);
    await show({ pins: SHOPS }, fake);
    expect(fake.moves.at(-1)?.view.zoom).toBeGreaterThan(10);
    fake.drag({ center: { latitude: 0, longitude: 0 }, zoom: 3 });
    const { length } = fake.moves;
    await show({ pins: SHOPS.slice(0, 1) }, fake);
    expect(fake.moves).toHaveLength(length);
  });

  test('goes where the app says, and tells where it came to rest', async () => {
    const onMove = mock<NonNullable<StreetMapProps['onMove']>>();
    const center = { latitude: 34.7, longitude: 135.5 };
    const fake = await show({ center, zoom: 12, onMove });
    expect(fake.now().view).toEqual({ center, zoom: 12 });
    await show({ center: { latitude: 43, longitude: 141 }, zoom: 9, onMove }, fake);
    expect(fake.moves.at(-1)?.view).toEqual({ center: { latitude: 43, longitude: 141 }, zoom: 9 });
    expect(onMove.mock.lastCall?.[0]).toMatchObject({ zoom: 9, center: { latitude: 43 } });
    expect(onMove.mock.lastCall?.[0].bounds.north).toBeGreaterThan(43);
    await show({ zoom: 7, onMove }, fake);
    expect(fake.moves.at(-1)?.view.zoom).toBe(7);
  });

  test('an app that hands back what it was told does not go round and round', async () => {
    const fake = fakeMap();
    let draws = 0;
    const again = (): void => {
      draws += 1;
      if (draws > 20) return;
      // New objects every time, as an app writes them
      draw(lib.StreetMap, {
        label: 'Our shops',
        map: { ...TILES },
        pins: structuredClone(SHOPS),
        engine: fake.engine,
        onMove: again,
      });
    };
    again();
    await settle();
    fake.drag({ center: { latitude: 1, longitude: 2 }, zoom: 5 });
    await settle();
    expect(draws).toBeLessThan(5);
    expect(fake.opened).toHaveLength(1);
    expect(fake.pictures).toHaveLength(0);
  });

  test('zooms with its buttons, as far as it may', async () => {
    const fake = await show({
      center: { latitude: 0, longitude: 0 },
      zoom: 4,
      minZoom: 4,
      maxZoom: 5,
    });
    expect(named('Zoom out').getAttribute('aria-disabled')).toBe('true');
    await press('Zoom in');
    expect(fake.moves.at(-1)?.view.zoom).toBe(5);
    expect(named('Zoom in').getAttribute('aria-disabled')).toBe('true');
    const { length } = fake.moves;
    await press('Zoom in');
    expect(fake.moves).toHaveLength(length);
  });

  test('the dark theme has a map of its own', async () => {
    const dark = { tiles: 'https://tiles.example/dark/{z}/{x}/{y}.png' };
    const fake = await show({ darkMap: dark });
    // happy-dom does not hand `color-scheme` down
    const style = spyOn(globalThis, 'getComputedStyle');
    style.mockReturnValue(
      Object.assign(document.createElement('i').style, { colorScheme: 'dark' }),
    );
    document.documentElement.dataset['soroeTheme'] = 'dark';
    await settle();
    await settle();
    expect(fake.pictures).toEqual([dark]);
    style.mockRestore();
    delete document.documentElement.dataset['soroeTheme'];
    await settle();
  });
});

describe('a bubble', () => {
  test('opens over a pin, takes the keyboard, and gives it back', async () => {
    const onSelect = mock<(pin: MapPin | null) => void>();
    await show({ onSelect });
    await press('Station');
    const bubble = one('[role="dialog"]');
    expect(bubble.getAttribute('aria-label')).toBe('Station');
    expect(bubble.textContent).toContain('Open until 9');
    expect(document.activeElement).toBe(bubble);
    expect(named('Station').getAttribute('aria-expanded')).toBe('true');
    expect(onSelect.mock.lastCall?.[0]?.id).toBe('a');
    await key(bubble, 'a');
    await key(bubble, 'Escape');
    expect(all('[role="dialog"]')).toHaveLength(0);
    expect(document.activeElement).toBe(named('Station'));
    expect(onSelect).toHaveBeenLastCalledWith(null);
    // A second press on the pin closes it as well
    await press('Station');
    await press('Station');
    expect(all('[role="dialog"]')).toHaveLength(0);
  });

  test('says what the app draws in it, for the pin the app chose', async () => {
    const details = (pin: MapPin): string => `More about ${pin.id}`;
    await show({ selected: 'b', details });
    expect(one('[role="dialog"]').textContent).toContain('More about b');
    // Nobody pressed anything: the keyboard stays where it is
    expect(document.activeElement).toBe(document.body);
    await press('Close');
    // The app has the word
    expect(all('[role="dialog"]')).toHaveLength(1);
    await show({ selected: null, details });
    expect(all('[role="dialog"]')).toHaveLength(0);
  });
});

describe('pins close together', () => {
  const crowd = Array.from({ length: 120 }, (_, index) => ({
    id: `p${index}`,
    title: `Pin ${index}`,
    latitude: 35,
    longitude: 139 + (index % 2) / 1000,
  }));
  const far = { center: { latitude: 35, longitude: 139 }, zoom: 8 };

  test('are one with their number, and come apart when it is pressed', async () => {
    const fake = await show({ pins: crowd, ...far });
    expect(names('[data-pin]')).toEqual(['120 places']);
    await press('120 places');
    expect(fake.moves.at(-1)?.view.zoom).toBeGreaterThan(17);
    expect(names('[data-pin]')).toEqual(['60 places', '60 places']);
    // The group with the keyboard is gone: it is on the one with the first of its pins
    expect(document.activeElement).toBe(all('[data-pin]')[0] ?? null);
    // These lie on one spot: a list, fifty at a time
    all('[data-pin]')[0]?.click();
    await settle();
    expect(one('[role="dialog"]').getAttribute('aria-label')).toBe('60 places');
    expect(all('[role="dialog"] li')).toHaveLength(50);
    all('[role="dialog"] button').at(-1)?.click();
    await settle();
    expect(all('[role="dialog"] li')).toHaveLength(60);
    one('[role="dialog"] li button').click();
    await settle();
    expect(one('[role="dialog"]').getAttribute('aria-label')).toBe('Pin 0');
    // It shows beside the group it is still a part of
    expect(names('[data-pin]')).toContain('Pin 0');
    await press('Close');
    expect(all('[role="dialog"]')).toHaveLength(0);
  });

  test('of more than 999 are named by what is drawn and by their number', async () => {
    const pins = Array.from({ length: 10 }, (_, index) =>
      crowd.map((pin) => ({ ...pin, id: `${index}-${pin.id}` })),
    ).flat();
    await show({ pins, ...far });
    expect(texts('[data-pin]')).toEqual(['999+']);
    expect(names('[data-pin]')).toEqual(['999+ (1200 places)']);
  });

  test('stay apart when the app wants it, up to 500 in sight', async () => {
    await show({ pins: crowd, ...far, group: false });
    expect(all('[data-pin]')).toHaveLength(120);
    const many = Array.from({ length: 501 }, (_, index) => ({ ...STATION, id: `m${index}` }));
    await show({
      pins: many,
      center: { latitude: 35.68, longitude: 139.76 },
      zoom: 8,
      group: false,
    });
    expect(names('[data-pin]')).toEqual(['501 places']);
    expect(one('[data-pin]').textContent).toBe('501');
  });

  test('the arrow keys go from pin to pin, and Tab stops once', async () => {
    await show();
    const stops = (): (string | null)[] => names('[data-pin][tabindex="0"]');
    expect(stops()).toEqual(['Park']);
    named('Park').focus();
    await key(named('Park'), 'ArrowRight');
    expect(document.activeElement).toBe(named('Station'));
    expect(stops()).toEqual(['Station']);
    await key(named('Station'), 'ArrowUp');
    await key(named('Park'), 'ArrowLeft');
    expect(document.activeElement).toBe(named('Harbour'));
    expect(await isTaken(named('Harbour'), 'x')).toBe(false);
  });
});

test('the words follow the language', async () => {
  const fake = await show({ locale: 'ja' });
  expect(fake.now().labels.map).toBe('地図');
  expect(named('拡大').tagName).toBe('BUTTON');
  await show({ locale: 'zh' }, fake);
  expect(fake.labels.at(-1)?.map).toBe('地图');
});

test('the styles are drawn only by the build that has them', () => {
  draw(lib.StreetMapStyles, { nonce: 'n' });
  expect(all('style')).toHaveLength(0);
  draw(StyleTag, { text: '.a{}', nonce: 'n' });
  expect(one('style').textContent).toBe('.a{}');
});
