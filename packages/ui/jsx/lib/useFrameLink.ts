import { useEffect, useMemo, useRef } from '#jsx';

import type { FrameMethods } from './frameCalls';
import { frameLink, type FrameLink, type FrameLinkOptions } from './frameLink';

/**
 * A link to the page inside a `Frame`, made once for the component: `const link = useFrameLink<Theirs>({ methods })`,
 * then `<Frame link={link}>` and `await link.remote.name()`. `methods` and `accepts` may change between
 * draws.
 */
export function useFrameLink<
  Theirs extends FrameMethods = FrameMethods,
  Own extends FrameMethods = FrameMethods,
>(options: FrameLinkOptions<Own> = {}): FrameLink<Theirs> {
  const optionsRef = useRef(options);
  // Calls come later than a draw: they see the options of the last one
  useEffect(() => {
    optionsRef.current = options;
  });
  return useMemo(() => frameLink<Theirs, Own>(() => optionsRef.current), []);
}
