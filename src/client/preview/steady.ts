/**
 * Keeps the last story on the screen until the next one is drawn. The old one has to go first, and the new
 * one has loaders, `beforeEach` and, on a docs page, stories of its own to wait for: without this the
 * canvas flashes empty, or half drawn, each time that another story is opened.
 *
 * A view transition stops the painting of the page while its callback runs, which is all that is used of
 * it: it is skipped, so nothing moves. Browsers without it show the steps in between.
 */
import type { ToManager, ViewMode } from '../channel';

/** Painting goes on after this time in any case: a story may wait for `requestAnimationFrame` to draw itself. */
const LONGEST_MS: Record<ViewMode, number> = { story: 300, docs: 1000 };
/** The manager lays its parts out for the story that was drawn: both are shown in one step. */
const LAYOUT_MS = 20;
const DRAWN = new Set<ToManager['type']>(['storyRendered', 'docsRendered', 'storyError']);

export type Steady = {
  /** Resolves when what is on the page can be taken down unseen. */
  hold: (next: ViewMode) => Promise<void>;
  /** Shows the page again once `msg` says that something was drawn. */
  heard: (msg: ToManager) => void;
};

/** Skipping a transition is no failure. */
const settle = ({ ready, finished }: ViewTransition): unknown =>
  Promise.allSettled([ready, finished]);

/** `embedded`: in the canvas of the catalog. A story on a page of its own is watched by tests, not held. */
export function steadyScreen(embedded: boolean): Steady {
  let release: (() => void) | undefined;
  let releasing: ReturnType<typeof setTimeout> | undefined;
  return {
    hold: (next) => {
      // Another story was chosen before the last one was shown: the page is held already
      clearTimeout(releasing);
      if (release !== undefined || !embedded || !('startViewTransition' in document))
        return Promise.resolve();
      const { promise: drawn, resolve: finish } = Promise.withResolvers<undefined>();
      const { promise: held, resolve: begin } = Promise.withResolvers<undefined>();
      const transition = document.startViewTransition(() => {
        begin(undefined);
        return drawn;
      });
      void settle(transition);
      const show = (): void => {
        clearTimeout(timer);
        clearTimeout(releasing);
        release = undefined;
        // Also calls the callback, if the page was hidden and nothing called it until now
        transition.skipTransition();
        finish(undefined);
      };
      const timer = setTimeout(show, LONGEST_MS[next]);
      release = show;
      return held;
    },
    heard: (msg) => {
      if (release === undefined || !DRAWN.has(msg.type)) return;
      clearTimeout(releasing);
      releasing = setTimeout(release, LAYOUT_MS);
    },
  };
}
