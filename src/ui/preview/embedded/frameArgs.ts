/**
 * Args for a story in an iframe on a page of an addon (`storyFrame(id, { args })`, `updateFrameArgs()`
 * and `resetFrameArgs()` of the preview API). They are kept on the iframe element, where the story reads
 * them each time it loads: a frame may load long after it was made, and load again when a file is saved.
 */
import { type Overrides, send, type ToPreview } from '../../../shared/channel/channel';
import { isRecord } from '../../../shared/guards';
import type { Args } from '../../../shared/types';

const KEY = '__SOROE_ARGS__';

/** `undefined`: a page without frames, such as a test's. */
function argsOn(frame: Element | null | undefined): Args {
  const args: unknown = frame === null || frame === undefined ? undefined : Reflect.get(frame, KEY);
  return isRecord(args) ? args : {};
}

function tell(frame: HTMLIFrameElement, msg: ToPreview): void {
  if (frame.contentWindow !== null) send(frame.contentWindow, msg);
}

/** Changes args of the story in the frame; an arg that is `undefined` goes away. */
export function updateFrameArgs(frame: HTMLIFrameElement, patch: Args): void {
  // What cannot be sent throws here, also while the frame has not loaded yet
  const args = structuredClone(patch);
  Reflect.set(frame, KEY, { ...argsOn(frame), ...args });
  tell(frame, { type: 'updateArgs', args });
}

/** Gives the story in the frame its own args again: all of them, or only `keys`. */
export function resetFrameArgs(frame: HTMLIFrameElement, keys?: string[]): void {
  const kept = Object.entries(argsOn(frame)).filter(([key]) => keys?.includes(key) === false);
  Reflect.set(frame, KEY, Object.fromEntries(kept));
  tell(frame, { type: 'resetArgs', ...(keys === undefined ? {} : { keys }) });
}

/**
 * Inside the frame: `over` with the args that the page around it gives. They are read when the story is
 * prepared, as a change that comes before that finds no story to change. A page of another origin has no
 * way in: `frameElement` is `null` then.
 */
export const withFrameArgs = (over: Overrides): Overrides => ({
  ...over,
  get given() {
    // Copied, so that its objects are of this page
    return structuredClone(argsOn(globalThis.frameElement));
  },
});
