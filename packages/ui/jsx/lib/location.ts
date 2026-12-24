/** Asking the browser where the device is, without anything to see: what `useCurrentLocation` stands on. */

/** Why there is no location. Each has its own words, with what to do next. */
export type LocationError = 'denied' | 'unavailable' | 'timeout' | 'unsupported';

/** Where the device is. Nothing is sent anywhere: the app decides what to do with it. */
export type CurrentLocation = {
  /** In degrees, north of the equator. South of it is below 0. */
  latitude: number;
  /** In degrees, east of Greenwich. West of it is below 0. */
  longitude: number;
  /** It is right to so many meters: about 10 outdoors on a phone, a kilometer and more on some computers. */
  accuracy: number;
  /** In meters, where the device can tell. */
  altitude: number | undefined;
  /** When it was measured, in milliseconds as `Date.now()`. */
  time: number;
};

export type LocateOptions = {
  /** Asks for the best the device can do, such as GPS. It takes longer and uses more of the battery. */
  accurate?: boolean | undefined;
  /** How many seconds it may take after the person allowed it: 15. */
  timeout?: number | undefined;
  /** Takes a location that is at most so many seconds old, without measuring again: 0. */
  maxAge?: number | undefined;
};

/** How long the person has to answer the browser, in seconds: some browsers never say that the question was closed. */
const ANSWER = 120;

/** What the codes of the browser are called elsewhere. */
const NAMES: Readonly<Record<number, string>> = { 1: 'NotAllowedError', 3: 'TimeoutError' };

/** What a failed try means for the person. */
export function locationErrorOf(error: unknown): LocationError {
  const name = error instanceof Error ? error.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'denied';
  if (name === 'TimeoutError') return 'timeout';
  return name === 'NotSupportedError' ? 'unsupported' : 'unavailable';
}

/** Whether this browser, on this page, tells a location at all. A page without https does not. */
const canLocate = (): boolean =>
  // oxlint-disable-next-line typescript/no-unnecessary-condition -- 位置を持たないブラウザーもある
  globalThis.isSecureContext && typeof navigator.geolocation?.getCurrentPosition === 'function';

/** Asks once. The browser asks the person the first time, so call it from a press. */
export function locateDevice(options: LocateOptions = {}): Promise<CurrentLocation> {
  const { accurate = false, timeout = 15, maxAge = 0 } = options;
  return new Promise((resolve, reject) => {
    if (!canLocate()) {
      reject(new DOMException('This page is told no location.', 'NotSupportedError'));
      return;
    }
    const timer = setTimeout(
      () => reject(new DOMException('No answer came.', 'TimeoutError')),
      (timeout + ANSWER) * 1000,
    );
    navigator.geolocation.getCurrentPosition(
      ({ coords, timestamp }) => {
        clearTimeout(timer);
        const { latitude, longitude, accuracy, altitude } = coords;
        resolve({
          latitude,
          longitude,
          accuracy,
          altitude: altitude ?? undefined,
          time: timestamp,
        });
      },
      ({ code, message }) => {
        clearTimeout(timer);
        reject(new DOMException(message, NAMES[code] ?? 'NotFoundError'));
      },
      { enableHighAccuracy: accurate, timeout: timeout * 1000, maximumAge: maxAge * 1000 },
    );
  });
}
