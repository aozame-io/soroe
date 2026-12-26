import { useRef, useEffect as useOwnEffect } from 'hono/jsx';

type Run = Parameters<typeof useOwnEffect>[0];
type Kept = { run?: Run; clean?: () => void };

/**
 * `useEffect` of hono/jsx, with the promise of React's: what an effect began is cleaned up before it
 * begins again. hono/jsx 5 puts an effect off to the next frame, and puts it off once more when the
 * component is drawn again before that. The effect then runs twice, and the first run is never cleaned
 * up: a timer that nobody can stop, or a camera whose picture is taken away while it starts.
 */
export function useEffect(effect: Run, deps?: readonly unknown[]): void {
  const keptRef = useRef<Kept>({});
  const run: Run = () => {
    // The same one again, of a frame with two draws
    if (keptRef.current.run === run) return keptRef.current.clean;
    keptRef.current.clean?.();
    const end = effect();
    // Only once: the next run cleans up what hono/jsx also does before it
    const clean = (): void => {
      if (keptRef.current.clean !== clean) return;
      delete keptRef.current.clean;
      end?.();
    };
    keptRef.current = { run, clean };
    return clean;
  };
  useOwnEffect(run, deps);
}
