import { useEffect, useRef, useState } from '#jsx';

import { isPoint, type GeoPoint } from './point';

/** A place that the search of the app found. */
export type FoundPlace = GeoPoint & {
  /** What the list of results says: the name, the address. */
  title: string;
};

export type PlaceSearch = (
  /** What the person wrote. */
  query: string,
  /** `signal` ends when the person searches for something else; `near` is the middle of the map. */
  options: { signal: AbortSignal; near: GeoPoint | undefined },
) => Promise<readonly FoundPlace[]>;

type SearchState = {
  status: 'idle' | 'searching' | 'done' | 'failed';
  found: readonly FoundPlace[];
};
const IDLE: SearchState = { status: 'idle', found: [] };
/** More results than this are no help to choose from. */
const MOST = 20;

/** Asks the app's search, one question at a time: a late answer to an earlier one is not shown. */
export function usePlaceSearch(search: PlaceSearch | undefined) {
  const [state, setState] = useState<SearchState>(IDLE);
  const underWayRef = useRef<AbortController | undefined>(undefined);
  useEffect(
    () => () => {
      underWayRef.current?.abort();
    },
    [],
  );
  const clear = (): void => {
    underWayRef.current?.abort();
    setState(IDLE);
  };
  const run = async (query: string, near: GeoPoint | undefined): Promise<void> => {
    clear();
    if (search === undefined || query.trim() === '') return;
    const own = new AbortController();
    underWayRef.current = own;
    setState({ status: 'searching', found: [] });
    try {
      const found = await search(query.trim(), { signal: own.signal, near });
      if (!own.signal.aborted)
        setState({ status: 'done', found: found.filter(isPoint).slice(0, MOST) });
    } catch {
      if (!own.signal.aborted) setState({ status: 'failed', found: [] });
    }
  };
  return { ...state, run, clear };
}
