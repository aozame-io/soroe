/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { DownloadIcon } from '#icons';
import { useEffect, useRef, useState, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Button } from '../button';
import { Icon } from '../icon';
import { useWords } from './context';
import { useKeptFocus } from './keepFocus';
import { VisuallyHidden } from './layout';
import { useMedia, type MediaErrorKind } from './media';
import { useChange } from './useChange';
import { VideoBar } from './videoBar';
import { actionOf, formatOf, placeOf, rateFrom, type VideoAction } from './videoKeys';
import { useNoSource, type VideoAttach, type VideoSource } from './videoSource';
import { useCaptions, useFullscreen, usePictureInPicture } from './videoState';

import s from './video.module.css';

export type { VideoAttach, VideoSource } from './videoSource';

export type VideoTrack = {
  /** A WebVTT file. */
  src: string;
  /** Its language, as `ja`. */
  lang: string;
  /** What the menu calls it: `日本語`. */
  label: string;
  /** Shows from the start. */
  shown?: boolean | undefined;
};

export type VideoProps = {
  /** The file. For several formats give `sources` instead. */
  src?: string | undefined;
  /** The same video in several formats, the best first. The browser plays the first it can. */
  sources?: readonly VideoSource[] | undefined;
  /** For streams the browser cannot play itself, as HLS or DASH: asked only then, it feeds the video with the app's own library. */
  attach?: VideoAttach | undefined;
  /** What the video is, for screen readers: `How to brew`. */
  title: string;
  /** A picture that shows until it plays. */
  poster?: string | undefined;
  /** Captions or subtitles. With them there is a menu that turns them on. */
  tracks?: readonly VideoTrack[] | undefined;
  /** Width by height of the picture, as `16 / 9`. */
  ratio?: string | undefined;
  /** Starts by itself. Browsers allow that only without sound: give `muted` too. */
  autoPlay?: boolean | undefined;
  muted?: boolean | undefined;
  /** Starts over at the end. */
  loop?: boolean | undefined;
  /** How much is loaded before it plays. */
  preload?: 'none' | 'metadata' | 'auto' | undefined;
  /** The speeds in the menu. */
  rates?: readonly number[] | undefined;
  /** How far the two buttons beside play go, in seconds. */
  skipSeconds?: number | undefined;
  /** Whether the page shows it wide. The player only has the button: the page changes its layout. */
  theater?: boolean | undefined;
  /** With it there is a theater button. Called with what it should become. */
  onTheaterChange?: ((theater: boolean) => void) | undefined;
  /** What to show when it cannot be played, in place of the message and the download link. */
  fallback?: ReactNode;
  /** Said in place of our message, with the same buttons. Also for what only the app knows, such as a failure of its library. */
  error?: ReactNode;
  /** Called when the button that tries again is pressed: take a given `error` away here. */
  onRetry?: (() => void) | undefined;
  /** Called when it cannot be played, with why. */
  onError?: ((kind: MediaErrorKind) => void) | undefined;
  onEnded?: (() => void) | undefined;
  className?: string | undefined;
};

const RATES = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;
const NO_TRACKS: readonly VideoTrack[] = [];

/**
 * A video with its own buttons, the same in every browser: play, back and on, the line of the time, the
 * volume, the speed, captions, the browser's small window, theater view and full screen. The keys are the
 * ones of video sites. Inside a `MiniWindowHost` it goes on while the pages change.
 */
export function Video({
  src,
  sources,
  attach,
  title,
  poster,
  tracks = NO_TRACKS,
  ratio = '16 / 9',
  autoPlay = false,
  muted = false,
  loop = false,
  preload = 'metadata',
  rates = RATES,
  skipSeconds = 10,
  theater = false,
  onTheaterChange,
  fallback,
  error,
  onRetry,
  onError,
  onEnded,
  className,
}: VideoProps) {
  const words = useWords();
  const keptRef = useKeptFocus();
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const files = sources ?? (src === undefined ? [] : [{ src }]);
  // Before `useMedia`, so that it hears of a failure first: one that a library takes over is not told
  const noSource = useNoSource(video, files, attach);
  const { state, controls } = useMedia(video);
  const full = useFullscreen(root, video);
  const pip = usePictureInPicture(video);
  const captions = useCaptions(video, tracks.length);
  const own: MediaErrorKind | undefined = noSource.taken ? undefined : state.error;
  const failed = own ?? (noSource.none ? 'unsupported' : undefined);
  // What the app says counts too: a library that gave up does not tell the video
  const isOut = failed !== undefined || error !== undefined;
  const waits = state.waiting && !isOut;

  useChange(failed, (kind) => onError?.(kind));
  useChange(state.ended || undefined, () => onEnded?.());

  const act = (action: VideoAction): void => {
    if (action.kind === 'toggle') controls.toggle();
    else if (action.kind === 'skip') controls.skip(action.by);
    else if (action.kind === 'volume') {
      controls.setMuted(false);
      controls.setVolume(Math.min(Math.max(state.volume + action.by, 0), 1));
    } else if (action.kind === 'mute') controls.setMuted(!state.muted);
    else if (action.kind === 'part') controls.seek(state.duration * action.of);
    else if (action.kind === 'rate') controls.setRate(rateFrom(rates, state.rate, action.by));
    else if (action.kind === 'fullscreen') full.toggle();
    else if (action.kind === 'pip') {
      if (pip.can) pip.toggle();
    } else if (action.kind === 'theater') onTheaterChange?.(!theater);
    else if (tracks.length > 0) captions.show(captions.shown === -1 ? 0 : -1);
  };

  // Listened to on the elements: a key anywhere in the player, and two taps on the picture
  const actRef = useRef(act);
  useEffect(() => {
    actRef.current = act;
  });
  useEffect(() => {
    if (root === null || video === null) return undefined;
    const key = (event: KeyboardEvent): void => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const action = actionOf(event.key, placeOf(event.target), skipSeconds);
      if (action === undefined) return;
      event.preventDefault();
      actRef.current(action);
    };
    const twice = (event: MouseEvent): void => {
      const box = video.getBoundingClientRect();
      const part = (event.clientX - box.left) / box.width;
      // The two taps played and paused it: the sides go back and on, the middle is full screen
      if (part < 1 / 3) actRef.current({ kind: 'skip', by: -skipSeconds });
      else if (part > 2 / 3) actRef.current({ kind: 'skip', by: skipSeconds });
      else actRef.current({ kind: 'fullscreen' });
    };
    root.addEventListener('keydown', key);
    video.addEventListener('dblclick', twice);
    return () => {
      root.removeEventListener('keydown', key);
      video.removeEventListener('dblclick', twice);
    };
  }, [root, video, skipSeconds]);

  const first = files[0];
  return (
    <section
      ref={setRoot}
      tabIndex={-1}
      aria-label={title}
      className={cx(s['video'], full.on && s['is-full'], className)}
    >
      <div className={s['stage']} style={full.on ? undefined : { aspectRatio: ratio }}>
        {/* eslint-disable-next-line jsx-a11y/media-has-caption -- the app gives the captions as `tracks` */}
        <video
          ref={setVideo}
          className={s['picture']}
          src={sources === undefined ? src : undefined}
          poster={poster}
          preload={preload}
          autoPlay={autoPlay}
          muted={muted}
          loop={loop}
          playsInline
          onClick={controls.toggle}
        >
          {sources?.map((one) => (
            <source key={one.src} src={one.src} type={one.type} />
          ))}
          {tracks.map((track) => (
            <track
              key={track.src}
              kind="subtitles"
              src={track.src}
              srcLang={track.lang}
              label={track.label}
              default={track.shown === true}
            />
          ))}
        </video>
        <VisuallyHidden status>{waits ? words.buffering : ''}</VisuallyHidden>
        {waits ? (
          <p className={s['waiting']} aria-hidden="true">
            {words.buffering}
          </p>
        ) : null}
        {isOut ? (
          <div ref={keptRef} className={s['failed']} role="status">
            {fallback ?? (
              <>
                <p>
                  {error ??
                    (failed === 'unsupported' && first !== undefined
                      ? words.cannotPlayVideo(files.map(formatOf).join(', '))
                      : words.cannotLoad)}
                </p>
                <div className={s['ways']}>
                  <Button
                    onClick={() => {
                      // The library brings the video later: playing now would be forgotten by then
                      if (noSource.again())
                        video?.addEventListener('canplay', controls.play, { once: true });
                      else controls.retry();
                      onRetry?.();
                    }}
                  >
                    {words.retry}
                  </Button>
                  {first === undefined ? null : (
                    <a className={s['download']} href={first.src} download>
                      <Icon name={DownloadIcon} />
                      {words.download}
                    </a>
                  )}
                </div>
              </>
            )}
          </div>
        ) : null}
      </div>
      <VideoBar
        state={state}
        controls={controls}
        disabled={isOut}
        skipSeconds={skipSeconds}
        rates={rates}
        tracks={tracks}
        captions={captions}
        pip={pip}
        full={full}
        theater={onTheaterChange === undefined ? undefined : theater}
        onTheaterChange={onTheaterChange}
      />
    </section>
  );
}
