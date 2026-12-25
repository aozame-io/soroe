/** The button that asks where the device is, and the same as state. */
import { afterEach, beforeEach, describe, expect, jest, mock, test } from 'bun:test';

import type { CurrentLocation, CurrentLocationState } from '../../../packages/ui/jsx/index';
import { flush, setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { locateDevice, locationErrorOf } = await import('../../../packages/ui/jsx/lib/location');

type Ask = Geolocation['getCurrentPosition'];
const geolocation = (getCurrentPosition: Ask | undefined, isSecure = true): void => {
  const value = getCurrentPosition === undefined ? undefined : { getCurrentPosition };
  Object.defineProperty(navigator, 'geolocation', { configurable: true, value });
  Object.defineProperty(globalThis, 'isSecureContext', { configurable: true, value: isSecure });
};
const coords = { latitude: 35.6812, longitude: 139.7671, accuracy: 20, altitude: null };
const found = { coords, timestamp: 5 } as unknown as GeolocationPosition;
const TOKYO: CurrentLocation = {
  latitude: 35.6812,
  longitude: 139.7671,
  accuracy: 20,
  altitude: undefined,
  time: 5,
};
const failing =
  (code: number): Ask =>
  (_, onError) =>
    onError?.({ code, message: 'no' } as GeolocationPositionError);

beforeEach(() => geolocation((onFound) => onFound(found)));
afterEach(clear);

async function press(): Promise<void> {
  one('button').click();
  await flush(60);
}
const alerts = (): (string | null)[] => all('[role="alert"]').map((el) => el.textContent);

describe('the button', () => {
  test('asks nothing until it is pressed, then hands the location over and says so', async () => {
    const ask = mock<Ask>((onFound) => onFound(found));
    geolocation(ask);
    const onLocate = mock<(location: CurrentLocation) => void>(() => undefined);
    draw(ui.LocationButton, { onLocate, accurate: true, timeout: 5, maxAge: 60 });
    await flush(60);
    expect(ask).not.toHaveBeenCalled();
    await press();
    expect(onLocate.mock.calls).toEqual([[TOKYO]]);
    expect(ask.mock.calls[0]?.[2]).toEqual({
      enableHighAccuracy: true,
      timeout: 5000,
      maximumAge: 60_000,
    });
    expect(one('[role="status"]').textContent).toBe('Location found');
  });
  test('each reason has its words, and the app is told', async () => {
    const onError = mock<(error: string) => void>(() => undefined);
    // oxlint-disable-next-line no-restricted-syntax -- 1 つずつ描いて読む
    for (const ask of [failing(1), failing(2), failing(3), undefined]) {
      geolocation(ask);
      draw(ui.LocationButton, { onLocate: () => undefined, onError });
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await press();
      expect(alerts()).toHaveLength(1);
      clear();
    }
    expect(onError.mock.calls).toEqual([['denied'], ['unavailable'], ['timeout'], ['unsupported']]);
  });
  test('a page without https says so without asking', async () => {
    const ask = mock<Ask>(() => undefined);
    geolocation(ask, false);
    draw(ui.LocationButton, { onLocate: () => undefined });
    await press();
    expect(ask).not.toHaveBeenCalled();
    expect(alerts()[0]).toContain('over https');
  });
  test('the reason goes when the next try works, and the app can give its own words', async () => {
    geolocation(failing(1));
    draw(ui.LocationButton, { onLocate: () => undefined, errors: { denied: 'Type it below.' } });
    await press();
    expect(alerts()).toEqual(['Type it below.']);
    geolocation((onFound) => onFound(found));
    await press();
    expect(alerts()).toEqual([]);
  });
});

describe('the location as state', () => {
  const own = (
    options: Parameters<typeof ui.useCurrentLocation>[0],
  ): (() => CurrentLocationState) => {
    let state: CurrentLocationState | undefined;
    draw(function Own() {
      state = ui.useCurrentLocation(options);
      return null;
    }, {});
    return () => {
      if (state === undefined) throw new Error('not drawn');
      return state;
    };
  };
  test('asks once at a time, and keeps the last location when a later try fails', async () => {
    const answers: { resolve: (at: CurrentLocation) => void; reject: (why: Error) => void }[] = [];
    const now = own({
      source: () =>
        new Promise((resolve, reject) => {
          answers.push({ resolve, reject });
        }),
    });
    now().locate();
    now().locate();
    await flush(60);
    expect([answers.length, now().state]).toEqual([1, 'locating']);
    answers[0]?.resolve(TOKYO);
    await flush(60);
    expect(now()).toMatchObject({ state: 'idle', location: TOKYO, error: undefined });
    now().locate();
    answers[1]?.reject(new Error('no signal'));
    await flush(60);
    expect(now()).toMatchObject({ state: 'idle', location: TOKYO, error: 'unavailable' });
  });
  test('an answer after the part is gone is dropped', async () => {
    const onLocate = mock<(location: CurrentLocation) => void>(() => undefined);
    let give: (at: CurrentLocation) => void = () => undefined;
    const now = own({
      onLocate,
      source: () =>
        new Promise((resolve) => {
          give = resolve;
        }),
    });
    await flush(60);
    now().locate();
    clear();
    give(TOKYO);
    await flush(60);
    expect(onLocate).not.toHaveBeenCalled();
  });
});

test('a browser that never answers is given up on, long after its own limit', async () => {
  geolocation(() => undefined);
  jest.useFakeTimers();
  const asked = locateDevice({ timeout: 10 });
  jest.advanceTimersByTime(129_000);
  expect(Bun.peek.status(asked)).toBe('pending');
  jest.advanceTimersByTime(1000);
  jest.useRealTimers();
  const why = await asked.then(
    () => undefined,
    (error: unknown) => locationErrorOf(error),
  );
  expect(why).toBe('timeout');
});
