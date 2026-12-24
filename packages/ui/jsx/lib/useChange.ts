import { useEffect, useRef } from '#jsx';

/**
 * Calls `tell` when the value has become another one, once for each change: hono/jsx, and React in
 * strict mode, run an effect twice for the same change, and what an app is told must not double.
 */
export function useChange<T>(value: T | undefined, tell: (value: T) => void): void {
  const toldRef = useRef<T | undefined>(undefined);
  useEffect(() => {
    if (toldRef.current === value) return;
    toldRef.current = value;
    if (value !== undefined) tell(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- told once for each change, not for each new function
  }, [value]);
}
