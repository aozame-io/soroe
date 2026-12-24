/**
 * A player of music: `useMedia` for one `<audio>`, and the tracks in the order they play. It draws
 * nothing. `PlayerBar`, `NowPlaying` and `TrackList` show what it gives.
 */
import { useEffect, useMemo, useRef, useState } from '#jsx';

import {
  elementOf,
  useMedia,
  type MediaControls,
  type MediaState,
  type MediaTarget,
} from './media';
import { useMediaSession } from './mediaSession';
import {
  nextIn,
  previousIn,
  queuedNext,
  startQueue,
  upcomingIn,
  withShuffle,
  type PlayQueue,
  type Random,
  type Repeat,
  type Track,
} from './playQueue';

export type Player = {
  /** All tracks, in the order of the list. */
  tracks: readonly Track[];
  /** The one that is playing, or was chosen to. */
  track: Track | undefined;
  /** What plays after it, in order. */
  upcoming: readonly Track[];
  state: MediaState;
  controls: MediaControls;
  shuffle: boolean;
  repeat: Repeat;
  /** Whether the button for the next track leads anywhere. */
  hasNext: boolean;
  /** Plays a track from its start. */
  playTrack: (id: string) => void;
  next: () => void;
  /** Back to the start of the track. In its first seconds, to the track before it. */
  previous: () => void;
  setShuffle: (shuffle: boolean) => void;
  setRepeat: (repeat: Repeat) => void;
  /** Puts a track right after the one that is playing. */
  playNext: (id: string) => void;
};

export type PlayerOptions = {
  tracks: readonly Track[];
  /** The id of the track that is ready when the page opens. Nothing plays until the user asks. */
  startAt?: string;
  shuffle?: boolean;
  repeat?: Repeat;
  /** Called when another track is chosen or begins, to keep it for the next visit. */
  onTrackChange?: (track: Track) => void;
  /**
   * Whether the lock screen and the buttons of a headset are told what plays, and may play, pause
   * and change the track. Left out, they are.
   */
  mediaSession?: boolean;
  /** In a test, a fixed order for shuffle. */
  random?: Random;
};

/** Pressed later than this, the button for the previous track goes to the start of this one. */
const RESTART_AFTER = 3;

/** Changes when a track is added, taken away, moved, or can be played or not. */
const shapeOf = (tracks: readonly Track[]): string =>
  tracks.map((track) => `${track.disabled === true ? '-' : '+'}${track.id}`).join('\n');

/**
 * The player of a list of tracks: `const player = usePlayer(audioRef, { tracks })`. When a track
 * ends, the next one plays, as shuffle and repeat say.
 */
export function usePlayer(target: MediaTarget, options: PlayerOptions): Player {
  const { tracks, startAt, onTrackChange, random = Math.random } = options;
  const { state, controls } = useMedia(target);
  const [queue, setQueue] = useState<PlayQueue>(() =>
    startQueue(tracks, {
      ...(startAt === undefined ? {} : { current: startAt }),
      shuffle: options.shuffle ?? false,
      repeat: options.repeat ?? 'off',
      random,
    }),
  );
  /** Whether the track that is loaded next should start by itself: not the one the page opens with. */
  const startsRef = useRef(false);
  const nowRef = useRef({ queue, tracks, state, onTrackChange, random });
  useEffect(() => {
    nowRef.current = { queue, tracks, state, onTrackChange, random };
  });

  const { current } = queue;
  const track = tracks.find((one) => one.id === current);
  const shape = shapeOf(tracks);
  const knownRef = useRef(shape);
  // Another list: what plays goes on if it is still in it
  useEffect(() => {
    if (knownRef.current === shape) return;
    knownRef.current = shape;
    const now = nowRef.current;
    setQueue((old) => ({
      ...withShuffle(old, now.tracks, old.shuffle, now.random),
      current: now.tracks.some((one) => one.id === old.current && one.disabled !== true)
        ? old.current
        : undefined,
    }));
  }, [shape]);

  // The file of the track goes into the element, which starts it when a track was asked for
  const src = track?.src;
  useEffect(() => {
    const el = elementOf(target);
    if (el === null || src === undefined) return;
    if (el.getAttribute('src') !== src) el.src = src;
    if (startsRef.current) controls.play();
  }, [src, current, target, controls]);

  useEffect(() => {
    const now = nowRef.current;
    const chosen = now.tracks.find((one) => one.id === current);
    if (chosen !== undefined && startsRef.current) now.onTrackChange?.(chosen);
  }, [current]);

  const actions = useMemo(() => {
    const go = (id: string | undefined): void => {
      if (id === undefined) return;
      startsRef.current = true;
      if (id === nowRef.current.queue.current) {
        controls.seek(0);
        controls.play();
      } else setQueue((old) => ({ ...old, current: id }));
    };
    return {
      go,
      playTrack: (id: string) => {
        const { tracks: all } = nowRef.current;
        if (all.some((one) => one.id === id && one.disabled !== true)) go(id);
      },
      next: () => go(nextIn(nowRef.current.queue, true)),
      previous: () => {
        const now = nowRef.current;
        const before = previousIn(now.queue);
        if (now.state.time > RESTART_AFTER || before === undefined) controls.seek(0);
        else go(before);
      },
      setShuffle: (shuffle: boolean) => {
        const now = nowRef.current;
        setQueue((old) => withShuffle(old, now.tracks, shuffle, now.random));
      },
      setRepeat: (repeat: Repeat) => setQueue((old) => ({ ...old, repeat })),
      playNext: (id: string) => {
        const { tracks: all } = nowRef.current;
        if (all.some((one) => one.id === id && one.disabled !== true))
          setQueue((old) => queuedNext(old, id));
      },
    };
  }, [controls]);

  // At its end, the track that follows: itself again, the next one, or nothing
  useEffect(() => {
    if (state.ended) actions.go(nextIn(nowRef.current.queue, false));
  }, [state.ended, actions]);

  useMediaSession(
    { track, state, controls, next: actions.next, previous: actions.previous },
    options.mediaSession ?? true,
  );

  const byId = new Map(tracks.map((one) => [one.id, one]));
  return {
    tracks,
    track,
    upcoming: upcomingIn(queue).flatMap((id) => byId.get(id) ?? []),
    state,
    controls,
    shuffle: queue.shuffle,
    repeat: queue.repeat,
    hasNext: nextIn(queue, true) !== undefined,
    playTrack: actions.playTrack,
    next: actions.next,
    previous: actions.previous,
    setShuffle: actions.setShuffle,
    setRepeat: actions.setRepeat,
    playNext: actions.playNext,
  };
}
