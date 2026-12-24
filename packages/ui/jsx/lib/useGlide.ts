import { useLayoutEffect, useMemo, useRef } from '#jsx';

import { glide, topsOf, type Tops } from '../motion';

/**
 * The children of a list go to their new places when `order` changes, for who calls what this returns
 * right before changing it. A new order from elsewhere is there at once: from where, nobody saw.
 */
export function useGlide(ref: { readonly current: HTMLElement | null }, order: string): () => void {
  const beforeRef = useRef<Tops | undefined>(undefined);
  // Not `useEffect`: that may run after the new order has already been seen
  useLayoutEffect(() => {
    const before = beforeRef.current;
    beforeRef.current = undefined;
    if (before !== undefined && ref.current !== null) glide(ref.current, before);
  }, [ref, order]);
  return useMemo(
    () => () => {
      beforeRef.current = ref.current === null ? undefined : topsOf(ref.current);
    },
    [ref],
  );
}
