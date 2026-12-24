/** What the tests of the drawn map share: a page where the map has a size, and shops to put on it. */
import { beforeAll } from 'bun:test';

import { flush, setupDom } from '../../../tests/dom';
import { all, draw, named } from '../../../tests/stage';
import type { PlaceFieldProps, StreetMapProps } from '../src/index';
import { fakeMap, type FakeMap } from './fakeMap';

setupDom();
export const lib = await import('../src/index');

/** happy-dom lays nothing out: the map is 800 × 400, unless a test says otherwise. It goes with the window. */
export const SIZE = { width: 800, height: 400 };
beforeAll(() => {
  Object.defineProperties(HTMLElement.prototype, {
    clientWidth: { configurable: true, get: () => SIZE.width },
    clientHeight: { configurable: true, get: () => SIZE.height },
  });
});

export const TILES = { tiles: 'https://tiles.example/{z}/{x}/{y}.png' };
export const SHOPS = [
  { id: 'a', title: 'Station', latitude: 35.68, longitude: 139.76, text: 'Open until 9' },
  { id: 'b', title: 'Park', latitude: 35.7, longitude: 139.7 },
  { id: 'c', title: 'Harbour', latitude: 35.6, longitude: 139.8, color: 'var(--soroe-danger)' },
];

export async function settle(): Promise<void> {
  await flush(60);
}

/** Draws a map with the shops, and gives the engine under it. */
export async function show(
  props: Partial<StreetMapProps> = {},
  fake: FakeMap = fakeMap(),
): Promise<FakeMap> {
  draw(lib.StreetMap, {
    label: 'Our shops',
    map: TILES,
    pins: SHOPS,
    engine: fake.engine,
    ...props,
  });
  await settle();
  return fake;
}

export async function showField(
  props: Partial<PlaceFieldProps> = {},
  fake: FakeMap = fakeMap(),
): Promise<FakeMap> {
  draw(lib.PlaceField, { label: 'Meeting point', map: TILES, engine: fake.engine, ...props });
  await settle();
  return fake;
}

export const press = async (name: string): Promise<void> => {
  named(name).click();
  await settle();
};
export const texts = (selector: string): string[] => all(selector).map((el) => el.textContent);
export const names = (selector: string): (string | null)[] =>
  all(selector).map((el) => el.getAttribute('aria-label'));
export const key = async (target: Element, name: string): Promise<KeyboardEvent> => {
  const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  await settle();
  return event;
};
/** Whether the map kept this key for itself. */
export const isTaken = async (target: Element, name: string): Promise<boolean> => {
  const { defaultPrevented } = await key(target, name);
  return defaultPrevented;
};
