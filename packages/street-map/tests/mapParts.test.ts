/** What there is besides the pins: their list, where the person is, a press, and what shows without a map. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { all, clear, named, one } from '../../../tests/stage';
import { MapError } from '../src/engine';
import type { GeoPoint } from '../src/point';
import { fakeMap } from './fakeMap';
import { isTaken, key, names, press, settle, show, SIZE, texts } from './mapStage';

afterEach(clear);

describe('the list of the pins', () => {
  test('opens with its button, and leads to a pin', async () => {
    const fake = await show();
    expect(all('[role="group"][aria-label="List of places"]')).toHaveLength(0);
    await press('List of places');
    all('li button')[2]?.click();
    await settle();
    const gone = fake.moves.map(({ view: { center, zoom } }) => [
      center.latitude,
      center.longitude,
      zoom,
    ]);
    expect(gone).toContainEqual([35.6, 139.8, 16]);
    expect(one('[role="dialog"]').getAttribute('aria-label')).toBe('Harbour');
    expect(texts('[aria-current="true"]')).toEqual(['Harbour']);
    await press('Close the list');
    expect(all('li button')).toHaveLength(0);
  });

  test('has the nearest first when it knows where the person is', async () => {
    await show({ location: { latitude: 35.61, longitude: 139.79 }, list: 'open' });
    expect(texts('li button')).toEqual(['Harbour1.4 km', 'Station8.2 km', 'Park13 km']);
  });

  test('makes room for the map on a phone, and can be left out', async () => {
    SIZE.width = 320;
    await show({ list: 'open' });
    one('li button').click();
    await settle();
    expect(all('[aria-label="List of places"][role="group"]')).toHaveLength(0);
    SIZE.width = 800;
    await show({ list: false });
    expect(all('[aria-label="List of places"]')).toHaveLength(0);
  });
});

describe('where the person is', () => {
  test('is a mark with its accuracy, and the map goes there when it changes', async () => {
    const fake = await show();
    await show({ location: { latitude: 35.65, longitude: 139.75, accuracy: 40 } }, fake);
    expect(named('You are here, to within 40 m').getAttribute('role')).toBe('img');
    expect(fake.moves.at(-1)?.view.center).toEqual({ latitude: 35.65, longitude: 139.75 });
    const wide = Number.parseFloat(
      named('You are here, to within 40 m').style.getPropertyValue('--wide'),
    );
    expect(wide).toBeGreaterThan(10);
    await show({ location: { latitude: 35.65, longitude: 139.75 } }, fake);
    expect(all('[aria-label="You are here"]')).toHaveLength(1);
    await show({ location: { latitude: Number.NaN, longitude: 0 } }, fake);
    expect(all('[aria-label^="You are here"]')).toHaveLength(0);
  });

  test('given from the start, it is a part of what is shown', async () => {
    const { opened, moves } = await show({ location: { latitude: 36.5, longitude: 139.75 } });
    expect((moves.at(-1)?.view ?? opened[0]?.view)?.center.latitude).toBeGreaterThan(36);
  });
});

describe('a press on the map', () => {
  test('tells the place, and Enter tells the middle', async () => {
    const onPress = mock<(point: GeoPoint) => void>();
    const center = { latitude: 35.12345678, longitude: 139 };
    const fake = await show({ onPress, center, zoom: 10 });
    fake.now().onPress({ latitude: 1, longitude: 2 });
    expect(onPress).toHaveBeenLastCalledWith({ latitude: 1, longitude: 2 });
    await key(one('canvas'), 'Enter');
    expect(onPress).toHaveBeenLastCalledWith({ latitude: 35.123457, longitude: 139 });
    await key(one('canvas'), 'ArrowLeft');
    expect(onPress).toHaveBeenCalledTimes(2);
    await show({ center, zoom: 10 }, fake);
    expect(await isTaken(one('canvas'), 'Enter')).toBe(false);
  });

  test('the wheel over a pin is for the map', async () => {
    await show();
    const wheel = mock((event: Event) => event.preventDefault());
    one('canvas').addEventListener('wheel', wheel);
    const over = new WheelEvent('wheel', { bubbles: true, cancelable: true });
    named('Park').dispatchEvent(over);
    expect(wheel).toHaveBeenCalledTimes(1);
    expect(over.defaultPrevented).toBe(true);
  });
});

describe('without a map', () => {
  test('it says that it is on its way', async () => {
    await show({}, fakeMap({ held: true }));
    expect(one('p[role="status"]').textContent).toBe('Loading the map…');
    expect(texts('[aria-label="Map data from"] li')).toEqual(['© OpenStreetMap']);
  });

  test('it says why, and the places are there to read', async () => {
    const onError = mock<(error: MapError) => void>();
    const fake = fakeMap({ fails: new MapError('webgl', new Error('no WebGL')) });
    await show({ onError }, fake);
    expect(one('[role="status"]').textContent).toBe('This browser cannot show the map.');
    expect(onError.mock.lastCall?.[0].kind).toBe('webgl');
    expect(texts('li button')).toEqual(['Station', 'Park', 'Harbour']);
    one('li button').click();
    await settle();
    expect(one('li').textContent).toBe('StationOpen until 9');
    expect(one('li button').getAttribute('aria-expanded')).toBe('true');
    one('li button').click();
    await settle();
    expect(one('li').textContent).toBe('Station');
    all('button')
      .find((button) => button.textContent === 'Try again')
      ?.click();
    await settle();
    expect(fake.opened).toHaveLength(2);
  });

  test('an error of an unknown kind, and one that comes later', async () => {
    const onError = mock<(error: MapError) => void>();
    await show({ onError }, fakeMap({ fails: 'gone' }));
    expect(onError.mock.lastCall?.[0]).toMatchObject({ kind: 'map', message: 'gone' });
    const fake = await show({ onError });
    fake.now().onError(new MapError('webgl', new Error('lost')));
    await settle();
    expect(one('[role="status"]').textContent).toBe('This browser cannot show the map.');
    expect(all('canvas')).toHaveLength(0);
  });

  test('a part that did not arrive is told beside the rest', async () => {
    const fake = await show();
    fake.now().onGap(new Error('500'));
    fake.now().onGap(new Error('500'));
    await settle();
    expect(one('[role="status"]').textContent).toBe('A part of the map could not be loaded.');
    expect(names('[data-pin]')).toHaveLength(3);
  });

  test('a style names its sources once it is there', async () => {
    const style = { style: 'https://maps.example/style.json' };
    await show({ map: style }, fakeMap({ held: true }));
    expect(all('[aria-label="Map data from"] li')).toHaveLength(0);
    const fake = await show({ map: style });
    expect(texts('[aria-label="Map data from"] li')).toEqual(['© OpenStreetMap']);
    fake.now().onCredits([{ text: 'City of Kyoto' }]);
    await settle();
    expect(texts('[aria-label="Map data from"] li')).toEqual(['City of Kyoto']);
  });
});
