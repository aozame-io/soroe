/** The location of the device as state: for `LocationButton`, and for an app that draws its own. */
import { useEffect, useRef, useState } from '#jsx';

import {
  locateDevice,
  locationErrorOf,
  type CurrentLocation,
  type LocateOptions,
  type LocationError,
} from './location';

export type CurrentLocationOptions = LocateOptions & {
  /** Told where the device is, each time it was asked for. */
  onLocate?: ((location: CurrentLocation) => void) | undefined;
  /** Told why there is no location. */
  onError?: ((error: LocationError) => void) | undefined;
  /** Another way to find it, in place of the browser: for a test, or for an app in a shell of its own. */
  source?: ((options: LocateOptions) => Promise<CurrentLocation>) | undefined;
};

export type CurrentLocationState = {
  /** `locating`: the browser asks the person, or measures. */
  state: 'idle' | 'locating';
  /** The last one that was found. */
  location: CurrentLocation | undefined;
  /** Why there is none, until the next try. */
  error: LocationError | undefined;
  /** Asks for it once. Call it from a press, so that the person knows why the browser asks. */
  locate: () => void;
};

type Live = Omit<CurrentLocationState, 'locate'>;

/** Where the device is, as state and one call. It asks nothing until `locate` is called, and sends nothing. */
export function useCurrentLocation(options: CurrentLocationOptions = {}): CurrentLocationState {
  const [live, setLive] = useState<Live>({ state: 'idle', location: undefined, error: undefined });
  /** Counts the tries, so that an answer after the part is gone is dropped. */
  const runRef = useRef(0);
  const isAskingRef = useRef(false);
  // The call reads what is drawn last
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });
  useEffect(
    () => () => {
      runRef.current += 1;
      isAskingRef.current = false;
    },
    [],
  );

  const ask = async (run: number): Promise<void> => {
    const { accurate, timeout, maxAge, source = locateDevice } = optionsRef.current;
    let location: CurrentLocation | undefined;
    let reason: LocationError | undefined;
    try {
      location = await source({ accurate, timeout, maxAge });
    } catch (error) {
      reason = locationErrorOf(error);
    }
    if (run !== runRef.current) return;
    isAskingRef.current = false;
    setLive((was) => ({ state: 'idle', location: location ?? was.location, error: reason }));
    if (location !== undefined) optionsRef.current.onLocate?.(location);
    if (reason !== undefined) optionsRef.current.onError?.(reason);
  };
  const locate = (): void => {
    if (isAskingRef.current) return;
    isAskingRef.current = true;
    runRef.current += 1;
    setLive((was) => ({ ...was, state: 'locating', error: undefined }));
    void ask(runRef.current);
  };
  return { ...live, locate };
}
