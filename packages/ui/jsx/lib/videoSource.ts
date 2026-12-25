import { useEffect, useRef, useState } from '#jsx';

export type VideoSource = {
  src: string;
  /** Its format, as `video/webm`. With it the browser skips a file it cannot play without loading it. */
  type?: string | undefined;
};

/**
 * Plays one file with a library of the app, as hls.js: it gives back what stops the library, or
 * nothing for a file it does not know.
 */
export type VideoAttach = (
  video: HTMLVideoElement,
  source: VideoSource,
) => (() => void) | undefined;

/** `networkState` when the browser found nothing it can play. */
const NO_SOURCE = 3;
/** The code of `video.error` for a file the browser cannot play. The others are for one that broke off. */
const NOT_SUPPORTED = 4;

export type NoSource = {
  /** None of the files can be played, and no library took one. */
  none: boolean;
  /** A library took a file over and has not started to load it: the browser's own failure is not one. */
  taken: boolean;
  /** Lets the library start over. False where there is none: then the browser tries again itself. */
  again: () => boolean;
};

/**
 * Whether none of the files can be played. Before saying so, the files are offered to `attach`,
 * in their order: the first it takes plays, and is stopped with the player.
 */
export function useNoSource(
  video: HTMLVideoElement | null,
  files: readonly VideoSource[],
  attach: VideoAttach | undefined,
): NoSource {
  const [state, setState] = useState<'fine' | 'none' | 'taken'>('fine');
  const againRef = useRef<(() => boolean) | undefined>(undefined);
  useEffect(() => {
    if (video === null) return undefined;
    let stop: (() => void) | undefined;
    const offer = (): void => {
      // oxlint-disable-next-line no-restricted-syntax -- offers one file after another until one is taken
      for (const file of files) {
        stop = attach?.(video, file);
        if (stop !== undefined) break;
      }
      setState(stop === undefined ? 'none' : 'taken');
    };
    // One file as `src` leaves an error on the video; several as `<source>` leave only the state
    const check = (): void => {
      const { error, networkState } = video;
      const cannot = error === null ? networkState === NO_SOURCE : error.code === NOT_SUPPORTED;
      if (!cannot) setState('fine');
      else if (stop === undefined) offer();
      else setState('none');
    };
    const loads = (): void => setState('fine');
    againRef.current = () => {
      if (stop === undefined) return false;
      stop();
      offer();
      return true;
    };
    // A file the browser knows it cannot play is given up before this runs: no event comes after.
    check();
    video.addEventListener('error', check, true);
    video.addEventListener('loadstart', loads);
    return () => {
      video.removeEventListener('error', check, true);
      video.removeEventListener('loadstart', loads);
      stop?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the files and the library of the first draw: another video is another `key`
  }, [video]);
  return {
    none: state === 'none',
    taken: state === 'taken',
    again: () => againRef.current?.() ?? false,
  };
}
