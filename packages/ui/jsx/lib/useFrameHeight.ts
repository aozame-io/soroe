import { useEffect, useMemo, useState } from '#jsx';

import { frameHeight } from './frameCalls';
import { follow, HOLD_TIME, NOT_FOLLOWING, release, type Following } from './frameSize';

/**
 * The height of a frame that follows the page inside: `grow` takes what the page says, from wherever
 * it comes, and `reset` forgets it for a new page.
 */
export function useFrameHeight(): {
  height: number | undefined;
  grow: (measured: number) => void;
  reset: () => void;
} {
  const [following, setFollowing] = useState<Following>(NOT_FOLLOWING);
  const isHeld = following.held !== undefined;
  // A height that was held back is taken after a moment, unless the page has said another by then
  useEffect(() => {
    if (!isHeld) return undefined;
    const timer = setTimeout(() => setFollowing((state) => release(state, Date.now())), HOLD_TIME);
    return () => clearTimeout(timer);
  }, [isHeld]);
  // The same two functions at every draw: effects that use them do not start again
  const set = useMemo(
    () => ({
      grow(measured: number): void {
        const next = frameHeight(measured);
        if (next !== undefined) setFollowing((state) => follow(state, next, Date.now()));
      },
      reset(): void {
        setFollowing(NOT_FOLLOWING);
      },
    }),
    [],
  );
  return { height: following.height, ...set };
}
