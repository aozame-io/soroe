/** Whether a story's interactions run when it opens: the user's choice, kept in the browser. */
import type { App } from '../app';
import { state, store } from '../state';

/** The story waits for the user to run its interactions. */
export const isHeld = (): boolean => !state.autoplay && state.play?.status === 'paused';

/** The same, also before the canvas has said whether the story has interactions. */
export const waitsToRun = (): boolean => !state.autoplay && (state.play === undefined || isHeld());

export function runInteractions(app: App): void {
  app.post({ type: 'playControl', action: 'end' });
}

/** Shows the story from the start again, and plays it if that is what opening it does. */
export function remount(app: Pick<App, 'post'>): void {
  app.post({ type: 'rerun', ...(state.autoplay ? {} : { autoplay: false }) });
}

export function setAutoplay(app: App, on: boolean): void {
  const waiting = isHeld();
  state.autoplay = on;
  store.set('autoplay', on);
  if (on && waiting) runInteractions(app);
  app.renderPanel();
  app.renderToolbar();
}
