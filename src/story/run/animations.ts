/** Lets what moves come to rest before a story is checked, as Storybook does (`waitForAnimations`). */

/** What still moves after this long, in ms, is checked as it is. */
const LONGEST = 5000;
/** How often to look again, in ms: Chrome never settles `finished` for what is in a closed `<details>`. */
const LOOK = 100;

function roots(root: Document | ShadowRoot): (Document | ShadowRoot)[] {
  return [
    root,
    ...[...root.querySelectorAll('*')].flatMap((el) =>
      el.shadowRoot === null ? [] : roots(el.shadowRoot),
    ),
  ];
}

/** Those that end: not one that repeats for ever, is paused, or follows the scroll position. */
const isEnding = (animation: Animation): boolean =>
  animation.playState === 'running' &&
  animation.timeline === document.timeline &&
  animation.effect?.getComputedTiming().endTime !== Infinity;

/**
 * Resolves when no animation or transition on the page is on its way to its end. An accessibility
 * check in the middle of a fade would measure colors that nobody is meant to read. At once when
 * nothing moves, and where there are no animations (happy-dom, jsdom).
 */
export async function animationsEnded(longest = LONGEST): Promise<void> {
  if (typeof document === 'undefined' || !('getAnimations' in document)) return;
  const end = performance.now() + longest;
  // oxlint-disable-next-line no-restricted-syntax -- one that ends can start another
  for (;;) {
    const running = roots(document)
      .flatMap((root) => root.getAnimations())
      .filter(isEnding);
    const left = end - performance.now();
    if (running.length === 0 || left <= 0) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // oxlint-disable-next-line no-await-in-loop -- as above
    await Promise.race([
      Promise.allSettled(running.map(({ finished }) => finished)),
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, Math.min(left, LOOK));
      }),
    ]);
    clearTimeout(timer);
  }
}
