/** Keeps a list that scrolls at its end while more comes in, until the reader scrolls away. */

/** How far from the end still counts as at the end, in pixels: a wheel rarely stops on the last one. */
export const END_SLACK = 24;

export type ScrollBox = Pick<HTMLElement, 'clientHeight' | 'scrollHeight' | 'scrollTop'>;

export const isAtEnd = (box: ScrollBox, slack = END_SLACK): boolean =>
  box.scrollHeight - box.scrollTop - box.clientHeight <= slack;

export type Follow = {
  /** Goes to the end, and follows again. */
  toEnd: () => void;
  stop: () => void;
};

/**
 * Follows the end of `scroller`: what is added, a text that grows and a picture that loads keep the
 * end in view. Once the reader has scrolled away nothing moves, and `onAway` hears whether there is
 * something below.
 */
export function followEnd(scroller: HTMLElement, onAway: (isAway: boolean) => void): Follow {
  let isFollowing = true;
  let isAway = false;
  const tell = (next: boolean): void => {
    if (next === isAway) return;
    isAway = next;
    onAway(next);
  };
  const toEnd = (): void => {
    isFollowing = true;
    scroller.scrollTop = scroller.scrollHeight;
    tell(false);
  };
  const onScroll = (): void => {
    isFollowing = isAtEnd(scroller);
    if (isFollowing) tell(false);
  };
  const onMore = (): void => {
    if (isFollowing) scroller.scrollTop = scroller.scrollHeight;
    else tell(!isAtEnd(scroller));
  };
  scroller.addEventListener('scroll', onScroll, { passive: true });
  const seen = new MutationObserver(onMore);
  seen.observe(scroller, { childList: true, subtree: true, characterData: true });
  // A picture that loads and a keyboard that opens change the height without changing the page
  const sized = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(onMore);
  sized?.observe(scroller);
  for (const child of scroller.children) sized?.observe(child);
  toEnd();
  return {
    toEnd,
    stop: () => {
      scroller.removeEventListener('scroll', onScroll);
      seen.disconnect();
      sized?.disconnect();
    },
  };
}
