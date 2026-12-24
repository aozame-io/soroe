/** Loads the data of a part when it is first asked for, and gives the same again after that. */

/** A load that failed is tried again when it is asked for again. */
export function loadOnce<Key, T>(read: (key: Key) => Promise<T>): (key: Key) => Promise<T> {
  const loaded = new Map<Key, Promise<T>>();
  const forget = async (key: Key, load: Promise<T>): Promise<void> => {
    try {
      await load;
    } catch {
      if (loaded.get(key) === load) loaded.delete(key);
    }
  };
  return (key) => {
    const before = loaded.get(key);
    if (before !== undefined) return before;
    const now = read(key);
    loaded.set(key, now);
    void forget(key, now);
    return now;
  };
}
