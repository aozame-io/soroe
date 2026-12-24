import { useEffect, useState } from '#jsx';

/** A part that is fetched when it is wanted. Undefined until it is there, and when it is not wanted. */
export function useLater<T>(isWanted: boolean, load: () => Promise<T>): T | undefined {
  const [part, setPart] = useState<{ part: T } | undefined>(undefined);
  useEffect(() => {
    if (!isWanted) return undefined;
    let isGone = false;
    // One that does not come is an error of the page: nobody would know that the comments are missing
    const fetchIt = async (): Promise<void> => {
      const loaded = await load();
      if (!isGone) setPart({ part: loaded });
    };
    void fetchIt();
    return () => {
      isGone = true;
    };
  }, [isWanted, load]);
  return isWanted ? part?.part : undefined;
}
