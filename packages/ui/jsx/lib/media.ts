/**
 * What is playing, and how to change it: the one place that listens to an `<audio>` or a `<video>`.
 * It draws nothing and takes no keys. Players for music, video and recordings are built on it.
 */
import { useEffect, useMemo, useRef, useState } from '#jsx';

/** Why it cannot play: stopped by the user, the network, a broken file, or a kind the browser does not play. */
export type MediaErrorKind = 'aborted' | 'network' | 'decode' | 'unsupported';

export type MediaState = {
  /** It was asked to play and has not ended. It may still be `waiting` for data. */
  playing: boolean;
  /** Where it is, in seconds. */
  time: number;
  /** How long it is, in seconds: 0 until that is known, `Infinity` for a broadcast with no end. */
  duration: number;
  /** Up to which second it is loaded, from where it is now. */
  buffered: number;
  /** From 0 to 1. */
  volume: number;
  muted: boolean;
  /** 1 is the normal speed. */
  rate: number;
  /** Playing was asked for, and there is not yet enough data to go on. */
  waiting: boolean;
  /** It is moving to another time. */
  seeking: boolean;
  /** There is something to show or to hear at this time: the first picture of a video is there. */
  ready: boolean;
  ended: boolean;
  error: MediaErrorKind | undefined;
};

export type MediaControls = {
  /** Where the browser does not let a page start by itself, nothing happens and `playing` stays false. */
  play: () => void;
  pause: () => void;
  toggle: () => void;
  /** Goes to a time in seconds. What is outside is brought to the nearest end. */
  seek: (time: number) => void;
  /** Goes on, or back, by some seconds: `skip(-10)`. */
  skip: (seconds: number) => void;
  /** From 0 to 1. Any volume above 0 also ends being muted. */
  setVolume: (volume: number) => void;
  setMuted: (muted: boolean) => void;
  /** Any speed above 0. */
  setRate: (rate: number) => void;
  /** Reads the file again after an `error`, and goes on from where it was. */
  retry: () => void;
};

export type Media = { state: MediaState; controls: MediaControls };

/** An element, or the ref of one: `useRef<HTMLAudioElement>(null)`. */
export type MediaTarget =
  | HTMLMediaElement
  | null
  | undefined
  | { readonly current: HTMLMediaElement | null | undefined };

export const NO_MEDIA: MediaState = {
  playing: false,
  time: 0,
  duration: 0,
  buffered: 0,
  volume: 1,
  muted: false,
  rate: 1,
  waiting: false,
  seeking: false,
  ready: false,
  ended: false,
  error: undefined,
};

const ERRORS: readonly (MediaErrorKind | undefined)[] = [
  undefined,
  'aborted',
  'network',
  'decode',
  'unsupported',
];

/** `HTMLMediaElement.HAVE_CURRENT_DATA` and `HAVE_FUTURE_DATA`. */
const HAS_NOW = 2;
const HAS_MORE = 3;

const within = (value: number, low: number, high: number): number =>
  Math.min(Math.max(value, low), high);

/** The end of the loaded stretch that the time is in. */
function loadedTo(el: HTMLMediaElement): number {
  const { buffered, currentTime } = el;
  const ends = Array.from({ length: buffered.length }, (_, i) => buffered.end(i));
  return ends.find((end, i) => buffered.start(i) <= currentTime && currentTime <= end) ?? 0;
}

/** All of it is read off the element, so that whatever changed it (the page, a key of the headset) is seen. */
export function readMedia(el: HTMLMediaElement): MediaState {
  const error = el.error === null ? undefined : (ERRORS[el.error.code] ?? 'unsupported');
  const going = !el.paused && !el.ended && error === undefined;
  return {
    playing: going,
    time: el.currentTime,
    duration: Number.isNaN(el.duration) ? 0 : el.duration,
    buffered: loadedTo(el),
    volume: el.volume,
    muted: el.muted,
    rate: el.playbackRate,
    waiting: going && el.readyState < HAS_MORE,
    seeking: el.seeking,
    ready: el.readyState >= HAS_NOW,
    ended: el.ended,
    error,
  };
}

function same(a: MediaState, b: MediaState): boolean {
  const other: Record<string, unknown> = b;
  return Object.entries(a).every(([key, value]) => Object.is(value, other[key]));
}

/** Every event after which one of the values may be another. */
const EVENTS = [
  'loadstart',
  'loadedmetadata',
  'loadeddata',
  'durationchange',
  'progress',
  'canplay',
  'canplaythrough',
  'play',
  'playing',
  'pause',
  'waiting',
  'stalled',
  'seeking',
  'seeked',
  'timeupdate',
  'ended',
  'ratechange',
  'volumechange',
  'emptied',
  'error',
] as const;

/** The same for a `<source>` inside that cannot be read: that tells only the `<source>`. */
const CAPTURED = ['error'] as const;

function listen(el: HTMLMediaElement, changed: () => void): () => void {
  EVENTS.forEach((type) => {
    el.addEventListener(type, changed);
  });
  CAPTURED.forEach((type) => {
    el.addEventListener(type, changed, true);
  });
  return () => {
    EVENTS.forEach((type) => {
      el.removeEventListener(type, changed);
    });
    CAPTURED.forEach((type) => {
      el.removeEventListener(type, changed, true);
    });
  };
}

export const elementOf = (target: MediaTarget): HTMLMediaElement | null =>
  target === null || target === undefined
    ? null
    : 'current' in target
      ? (target.current ?? null)
      : target;

/** The controls of whatever element `get` gives at the moment of the call. */
export function controlsOf(get: () => HTMLMediaElement | null): MediaControls {
  const start = async (): Promise<void> => {
    try {
      await get()?.play();
    } catch {
      // A page that may not start by itself is no error: the user presses play
    }
  };
  const play = (): void => void start();
  const seek = (time: number): void => {
    const el = get();
    if (el === null || Number.isNaN(time)) return;
    const end = Number.isFinite(el.duration) ? el.duration : Infinity;
    el.currentTime = within(time, 0, end);
  };
  return {
    play,
    pause: () => get()?.pause(),
    toggle: () => {
      const el = get();
      if (el === null) return;
      if (el.paused || el.ended) play();
      else el.pause();
    },
    seek,
    skip: (seconds) => seek((get()?.currentTime ?? 0) + seconds),
    setVolume: (volume) => {
      const el = get();
      if (el === null || Number.isNaN(volume)) return;
      el.volume = within(volume, 0, 1);
      if (volume > 0) el.muted = false;
    },
    setMuted: (muted) => {
      const el = get();
      if (el !== null) el.muted = muted;
    },
    setRate: (rate) => {
      const el = get();
      if (el !== null && rate > 0 && Number.isFinite(rate)) el.playbackRate = rate;
    },
    retry: () => {
      const el = get();
      if (el === null) return;
      const at = el.currentTime;
      el.load();
      el.currentTime = at;
      play();
    },
  };
}

/**
 * The state of an `<audio>` or a `<video>` and what changes it:
 * `const { state, controls } = useMedia(ref)`. The element is the app's own, so it can stay where
 * the pages change around it. One element may be given to several of these.
 */
export function useMedia(target: MediaTarget): Media {
  const [state, setState] = useState<MediaState>(NO_MEDIA);
  const heldRef = useRef<HTMLMediaElement | null>(null);
  const offRef = useRef<(() => void) | undefined>(undefined);
  // After every draw: a ref is filled only then, and may hold another element later
  useEffect(() => {
    const el = elementOf(target);
    if (el === heldRef.current) return;
    offRef.current?.();
    heldRef.current = el;
    const changed = (): void => {
      const next = el === null ? NO_MEDIA : readMedia(el);
      setState((now) => (same(now, next) ? now : next));
    };
    offRef.current = el === null ? undefined : listen(el, changed);
    changed();
  });
  useEffect(
    () => () => {
      offRef.current?.();
      // So that an effect that is run twice (React's strict mode) listens again
      heldRef.current = null;
      offRef.current = undefined;
    },
    [],
  );
  const controls = useMemo(() => controlsOf(() => heldRef.current), []);
  return { state, controls };
}
