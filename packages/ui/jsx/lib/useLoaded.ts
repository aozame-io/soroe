/** The data of a part that is loaded when it first shows, for a component. */
import { useEffect, useState } from '#jsx';

export type Loaded<T> = {
  /** Undefined until it is loaded. */
  value: T | undefined;
  isFailed: boolean;
  retry: () => void;
};

/** `load` has to be the same function each time, and to load a key only once (./loadOnce.ts). */
export function useLoaded<Key, T>(key: Key, load: (key: Key) => Promise<T>): Loaded<T> {
  const [loaded, setLoaded] = useState<{ key: Key; value?: T; isFailed?: boolean }>({ key });
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let isShown = true;
    const wait = async (): Promise<void> => {
      try {
        const value = await load(key);
        if (isShown) setLoaded({ key, value });
      } catch {
        if (isShown) setLoaded({ key, isFailed: true });
      }
    };
    void wait();
    return () => {
      isShown = false;
    };
  }, [key, load, tries]);
  // What belongs to another key is not shown while the new one loads
  const now = loaded.key === key ? loaded : { key };
  return {
    value: now.value,
    isFailed: now.isFailed === true,
    retry: () => {
      setLoaded({ key });
      setTries((n) => n + 1);
    },
  };
}
