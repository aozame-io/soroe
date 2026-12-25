/** A `<video>` for the tests of the player: happy-dom plays nothing. Call `setupDom()` first. */
import { mock } from 'bun:test';

import { one } from '../../stage';

export type Track = { mode: string };
type Values = {
  currentTime: number;
  duration: number;
  paused: boolean;
  ended: boolean;
  readyState: number;
  volume: number;
  muted: boolean;
  playbackRate: number;
  networkState: number;
  error: { code: number } | null;
};
export type Faked = HTMLVideoElement & {
  did: { play: ReturnType<typeof mock>; load: ReturnType<typeof mock> };
  tracks: Track[];
};

/** Gives the `<video>` that was drawn values a test can set: happy-dom plays nothing. */
export function faked(values: Partial<Values> = {}, tracks: Track[] = []): Faked {
  const el = one('video');
  const state: Values = {
    currentTime: 0,
    duration: 100,
    paused: true,
    ended: false,
    readyState: 4,
    volume: 1,
    muted: false,
    playbackRate: 1,
    networkState: 1,
    error: null,
    ...values,
  };
  (Object.keys(state) as (keyof Values)[]).forEach((key) => {
    Object.defineProperty(el, key, {
      configurable: true,
      get: () => state[key],
      set: (value: never) => {
        state[key] = value;
      },
    });
  });
  const list = Object.assign([...tracks], {
    addEventListener: (): void => {},
    removeEventListener: (): void => {},
  });
  Object.defineProperty(el, 'textTracks', { configurable: true, get: () => list });
  const did = {
    play: mock(async () => {
      state.paused = false;
      await Promise.resolve();
    }),
    pause: mock(() => {
      state.paused = true;
    }),
    load: mock(() => {
      state.error = null;
    }),
  };
  // What the browser can do is read off the elements after the first draw
  Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, value: browser.can });
  Object.defineProperty(document, 'pictureInPictureEnabled', {
    configurable: true,
    value: browser.can,
  });
  Object.assign(document, { exitFullscreen: asked.exit, exitPictureInPicture: asked.leave });
  Object.assign(one('section'), { requestFullscreen: browser.can ? asked.fullscreen : undefined });
  Object.assign(el, { requestPictureInPicture: browser.can ? asked.pip : undefined });
  return Object.assign(el, did, { did, tracks: list }) as unknown as Faked;
}

export const asked = {
  fullscreen: mock(async (): Promise<void> => {}),
  exit: mock(async (): Promise<void> => {}),
  pip: mock(async () => ({})),
  leave: mock(async (): Promise<void> => {}),
};
/** Whether the browser of the next `faked()` has full screen and its small window. */
export const browser = { can: true };
