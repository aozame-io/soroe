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

/** Whether the browser itself keeps what is in view in its place. Safari learned it late. */
const anchors = (): boolean =>
  typeof CSS !== 'undefined' && CSS.supports('overflow-anchor', 'auto');

/** Where the first message is in what scrolls. A line about loading above it is not one. */
type Top = { first: Element; at: number };
const topOf = (
  scroller: HTMLElement,
  first: Element | null = scroller.querySelector('article'),
): Top | undefined => {
  if (first === null || !scroller.contains(first)) return undefined;
  const at = first.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
  return { first, at: at + scroller.scrollTop };
};

/**
 * Follows the end of `scroller`: what is added, a text that grows and a picture that loads keep the
 * end in view. Once the reader has scrolled away what they read stays where it is, also when older
 * messages come above it. Then `onAway` hears whether there is something below.
 */
export function followEnd(scroller: HTMLElement, onAway: (isAway: boolean) => void): Follow {
  let isFollowing = true;
  let isAway = false;
  let top: Top | undefined;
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
  const hold = (): void => {
    const now = top === undefined ? undefined : topOf(scroller, top.first);
    if (top === undefined || now === undefined || now.at === top.at) return;
    // At the very top no browser does, and a line that says it loads is to be seen: it moves nothing
    const isOurs =
      scroller.scrollTop > 0 ? !anchors() : scroller.querySelector('article') !== top.first;
    if (isOurs) scroller.scrollTop += now.at - top.at;
  };
  const onMore = (): void => {
    if (isFollowing) scroller.scrollTop = scroller.scrollHeight;
    else tell(!isAtEnd(scroller));
    top = topOf(scroller);
  };
  scroller.addEventListener('scroll', onScroll, { passive: true });
  const seen = new MutationObserver(() => {
    if (!isFollowing) hold();
    onMore();
  });
  seen.observe(scroller, { childList: true, subtree: true, characterData: true });
  // A picture that loads and a keyboard that opens change the height without changing the page
  const sized = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(onMore);
  sized?.observe(scroller);
  [...scroller.children].forEach((child) => {
    sized?.observe(child);
  });
  toEnd();
  top = topOf(scroller);
  return {
    toEnd,
    stop: () => {
      scroller.removeEventListener('scroll', onScroll);
      seen.disconnect();
      sized?.disconnect();
    },
  };
}
