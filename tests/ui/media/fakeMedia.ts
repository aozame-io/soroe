/** An `<audio>` for the tests of the players: happy-dom plays nothing. Call `setupDom()` first. */
import { mock, type Mock } from 'bun:test';

export type Fake = {
  currentTime: number;
  duration: number;
  paused: boolean;
  ended: boolean;
  seeking: boolean;
  readyState: number;
  volume: number;
  muted: boolean;
  playbackRate: number;
  error: { code: number } | null;
  buffered: { length: number; start: (i: number) => number; end: (i: number) => number };
};

export const ranges = (...pairs: [number, number][]): Fake['buffered'] => ({
  length: pairs.length,
  start: (i) => pairs[i]?.[0] ?? 0,
  end: (i) => pairs[i]?.[1] ?? 0,
});

/** What the element was asked to do: `el.did.play` is the mock behind `el.play`. */
export type FakeAudio = HTMLAudioElement &
  Fake & {
    did: { play: Mock<() => Promise<void>>; pause: Mock<() => void>; load: Mock<() => void> };
  };

/** An `<audio>` whose values are set by the test, as the browser would after reading a file. */
export function audio(values: Partial<Fake> = {}): FakeAudio {
  const el = document.createElement('audio');
  const state: Fake = {
    currentTime: 0,
    duration: Number.NaN,
    paused: true,
    ended: false,
    seeking: false,
    readyState: 0,
    volume: 1,
    muted: false,
    playbackRate: 1,
    error: null,
    buffered: ranges(),
    ...values,
  };
  (Object.keys(state) as (keyof Fake)[]).forEach((key) => {
    Object.defineProperty(el, key, {
      configurable: true,
      get: () => state[key],
      set: (value: never) => {
        state[key] = value;
      },
    });
  });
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
  return Object.assign(el, did, { did });
}

export const tell = (el: Element, type: string): boolean => el.dispatchEvent(new Event(type));
