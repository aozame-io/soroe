/** The moments at which something that shows a time is drawn again. */
import { useEffect, useState } from '#jsx';

/** The clock that everything that shows a time reads, in one place: a test puts its own in. */
export const clock = { now: (): number => Date.now() };

/** How long until the next multiple of `every` after `origin`. Never 0. */
export const untilNext = (now: number, every: number, origin: number): number =>
  every - ((((now - origin) % every) + every) % every);

/**
 * The time of the last tick, in milliseconds: one at once, then one at each multiple of `every` after
 * `origin`, so that everything on the page changes together. Undefined until the first one, which a
 * server never gets to, and with no `every` it stands still. A tab that comes back to the front ticks
 * at once: browsers slow the timers of the ones in the back.
 */
export function useTicks(every: number | undefined, origin = 0): number | undefined {
  const [at, setAt] = useState<number | undefined>(undefined);
  useEffect(() => {
    if (every === undefined) return undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = (): void => {
      const now = clock.now();
      setAt(now);
      timer = setTimeout(tick, untilNext(now, every, origin));
    };
    const onShown = (): void => {
      if (document.hidden) return;
      clearTimeout(timer);
      tick();
    };
    tick();
    document.addEventListener('visibilitychange', onShown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onShown);
    };
  }, [every, origin]);
  return at;
}
