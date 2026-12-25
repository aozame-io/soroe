/**
 * Tells the device what plays, so that the lock screen, a watch and the buttons of a headset show
 * the track and can play, pause and change it (the Media Session API). Where a browser has none,
 * nothing happens.
 */
import { useEffect } from '#jsx';

import type { MediaControls, MediaState } from './media';
import type { Track } from './playQueue';

type Doing = {
  track: Track | undefined;
  state: MediaState;
  controls: MediaControls;
  next: () => void;
  previous: () => void;
};

/** How far the buttons for going back and on move when the device names no time. */
const SKIP = 10;

const sessionOf = (): MediaSession | undefined =>
  typeof navigator === 'undefined' ? undefined : navigator.mediaSession;

/** A browser may not know an action, and then throws: the others are still set. */
function handle(
  session: MediaSession,
  action: MediaSessionAction,
  run: MediaSessionActionHandler | null,
) {
  try {
    session.setActionHandler(action, run);
  } catch {
    // This device has no such button
  }
}

/** With `on` false it tells nothing: for an app that speaks to the device itself. */
export function useMediaSession(doing: Doing, on: boolean): void {
  const { track, state, controls, next, previous } = doing;
  const { title, artist, album, artwork } = track ?? {};
  const has = track !== undefined;

  useEffect(() => {
    const session = sessionOf();
    if (!on || session === undefined || typeof MediaMetadata === 'undefined') return;
    session.metadata =
      title === undefined
        ? null
        : new MediaMetadata({
            title,
            artist: artist ?? '',
            album: album ?? '',
            artwork: artwork === undefined ? [] : [{ src: artwork }],
          });
  }, [on, title, artist, album, artwork]);

  useEffect(() => {
    const session = sessionOf();
    if (!on || session === undefined || !has) return undefined;
    const set: [MediaSessionAction, MediaSessionActionHandler][] = [
      ['play', () => controls.play()],
      ['pause', () => controls.pause()],
      ['previoustrack', () => previous()],
      ['nexttrack', () => next()],
      [
        'seekto',
        (asked) => {
          if (asked.seekTime !== undefined) controls.seek(asked.seekTime);
        },
      ],
      ['seekbackward', (asked) => controls.skip(-(asked.seekOffset ?? SKIP))],
      ['seekforward', (asked) => controls.skip(asked.seekOffset ?? SKIP)],
    ];
    set.forEach(([action, run]) => {
      handle(session, action, run);
    });
    return () => {
      set.forEach(([action]) => {
        handle(session, action, null);
      });
    };
  }, [on, has, controls, next, previous]);

  const { playing, duration, rate } = state;
  // Told when the track, its length or its speed is another: the device counts the seconds itself
  const from = playing ? 'playing' : 'paused';
  useEffect(() => {
    const session = sessionOf();
    if (!on || session === undefined || !has) return;
    session.playbackState = from;
    if (!Number.isFinite(duration) || duration <= 0) return;
    try {
      session.setPositionState({
        duration,
        playbackRate: rate,
        position: Math.min(Math.max(state.time, 0), duration),
      });
    } catch {
      // A browser that does not take a position
    }
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- 位置は端末が数えるので、時刻が進むたびには伝えない。曲・長さ・速さ・再生と停止・シークの終わりで伝える
  }, [on, has, from, duration, rate, state.seeking, title]);
}
