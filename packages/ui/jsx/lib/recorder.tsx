/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CloseIcon, MicIcon, PauseIcon, PlayIcon, ResetIcon, StopIcon, TrashIcon } from '#icons';
import { useEffect, useRef, useState, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Button, IconButton } from '../button';
import { Icon } from '../icon';
import { lookOf, type LookProps } from '../look';
import { useWords } from './context';
import { VisuallyHidden } from './layout';
import { barsOf, clockOf, quietly, type MicError, type Recording } from './recording';
import { useRecorder, type RecorderOptions } from './useRecorder';
import type { Words } from './words';

import s from './recorder.module.css';

export type WaveformProps = {
  /** What it shows, for screen readers: `Recording, 0:12`. */
  label: string;
  /** How loud it is over time, each from 0 to 1. */
  levels: readonly number[];
  /** How many bars there are. More levels are put together, the loudest of each part. */
  bars?: number;
  /** How much of it has been played, from 0 to 1: the bars up to there are in the accent color. */
  progress?: number;
  /** While it records: the newest level is at the end, and the bars before it are empty at first. */
  live?: boolean;
};

/** Sound as bars: how loud a recording is over time. It only shows; a button beside it plays. */
export function Waveform({ label, levels, bars = 48, progress, live = false }: WaveformProps) {
  const shown = live
    ? [
        ...Array.from({ length: Math.max(0, bars - levels.length) }, () => 0),
        ...levels.slice(-bars),
      ]
    : barsOf(levels, bars);
  const played = progress === undefined ? 0 : Math.round(progress * shown.length);
  return (
    <span className={s['waveform']} role="img" aria-label={label}>
      {shown.map((level, at) => (
        <span
          // oxlint-disable-next-line react/no-array-index-key -- 棒は場所で決まる。入れ替わらない
          key={at}
          className={cx(s['bar'], at < played && s['is-played'])}
          style={{ height: `${String(Math.max(6, Math.round(level * 100)))}%` }}
        />
      ))}
    </span>
  );
}

const micWords = (words: Words): Record<MicError, string> => ({
  denied: words.micDenied,
  missing: words.micMissing,
  busy: words.micBusy,
  unsupported: words.micUnsupported,
  failed: words.micFailed,
});

export type RecorderProps = Omit<LookProps, 'accent'> &
  Pick<RecorderOptions, 'capture' | 'maxSeconds'> & {
    /** What is recorded, for screen readers: `Voice message`. */
    label: string;
    /** Told what was recorded, when it is stopped. Nothing is sent: upload the `blob` where you want. */
    onRecord: (recording: Recording) => void;
    /** Told when the recording is deleted, or recorded again. */
    onDiscard?: () => void;
    /** Told why the microphone gave nothing. The words are shown here already. */
    onError?: (error: MicError) => void;
    /** Other words for the reasons: `{ denied: 'Allow the microphone in Settings > Privacy.' }`. */
    errors?: Partial<Record<MicError, ReactNode>>;
    /** The text of the button that starts: `Record`. */
    recordLabel?: string;
  };

/** The part of a recording that the player needs. */
type Played = { url: string; isPlaying: boolean; progress: number };

/**
 * Records from the microphone: a button starts, the level and the time show while it records, and
 * what was recorded can be heard, recorded again or deleted. It sends nothing: `onRecord` hands the
 * recording to the app.
 */
export function Recorder({
  label,
  onRecord,
  onDiscard,
  onError,
  errors,
  recordLabel,
  capture,
  maxSeconds,
  ...look
}: RecorderProps) {
  const words = useWords();
  const [recording, setRecording] = useState<Recording | undefined>(undefined);
  const [played, setPlayed] = useState<Played | undefined>(undefined);
  const [said, setSaid] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  /**
   * The focus follows the button that was pressed to the one that takes its place. It holds the
   * main button of the time of the press: an effect of an older drawing can run after the press.
   */
  const fromRef = useRef<Element | null | undefined>(undefined);
  const mainOf = (): HTMLElement | null =>
    rootRef.current?.querySelector<HTMLElement>('[data-main]') ?? null;
  const mic = useRecorder({
    ...(capture === undefined ? {} : { capture }),
    ...(maxSeconds === undefined ? {} : { maxSeconds }),
    onRecord: (next) => {
      // The recording comes a moment after the press, and its buttons take the place of the first
      const held = document.activeElement;
      if (held === document.body || rootRef.current?.contains(held) === true) {
        fromRef.current = mainOf();
      }
      setRecording(next);
      setSaid(words.recorded(clockOf(next.seconds)));
      onRecord(next);
    },
  });
  const { state, error } = mic;
  useEffect(() => {
    if (error !== undefined) onError?.(error);
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- 理由が変わったときだけ知らせる
  }, [error]);
  useEffect(() => {
    if (state === 'recording') setSaid(words.recording);
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- 始まったときに 1 回だけ言う
  }, [state]);
  // The recording as an address that `<audio>` can play, given back when it goes
  useEffect(() => {
    if (recording === undefined) {
      setPlayed(undefined);
      return undefined;
    }
    const url = URL.createObjectURL(recording.blob);
    setPlayed({ url, isPlaying: false, progress: 0 });
    return () => URL.revokeObjectURL(url);
  }, [recording]);
  useEffect(() => {
    const main = mainOf();
    if (fromRef.current === undefined || main === null || main === fromRef.current) return;
    if (main.getAttribute('aria-busy') === 'true') return;
    fromRef.current = undefined;
    main.focus();
  });

  const follow = (act: () => void) => (): void => {
    fromRef.current = mainOf();
    act();
  };
  const discard = (): void => {
    setRecording(undefined);
    setSaid('');
    onDiscard?.();
  };
  const toggle = (): void => {
    const audio = audioRef.current;
    if (audio === null) return;
    if (audio.paused) void quietly(audio.play());
    else audio.pause();
  };
  const hear = (isPlaying: boolean, progress?: number): void =>
    setPlayed((was) =>
      was === undefined ? was : { ...was, isPlaying, progress: progress ?? was.progress },
    );
  const time = clockOf(recording?.seconds ?? mic.seconds);

  let content: ReactNode;
  if (state === 'recording') {
    content = (
      <>
        <button
          type="button"
          data-main=""
          className={cx(s['round'], s['is-stop'])}
          title={words.stop}
          aria-label={words.stop}
          onClick={follow(mic.stop)}
        >
          <Icon name={StopIcon} />
        </button>
        <Waveform label={words.recording} levels={mic.levels} live />
        <span className={s['time']}>
          {time}
          {maxSeconds === undefined ? null : ` / ${clockOf(maxSeconds)}`}
        </span>
        <IconButton
          icon={<CloseIcon />}
          label={words.cancel}
          onClick={follow(() => {
            mic.cancel();
            setSaid('');
          })}
        />
      </>
    );
  } else if (recording !== undefined && played !== undefined) {
    content = (
      <>
        {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- 使う人が今録った自分の声。字幕にする文は無い */}
        <audio
          ref={audioRef}
          src={played.url}
          preload="auto"
          onPlay={() => hear(true)}
          onPause={() => hear(false)}
          onEnded={() => hear(false, 0)}
          onTimeUpdate={() =>
            hear(
              audioRef.current?.paused === false,
              Math.min(1, (audioRef.current?.currentTime ?? 0) / Math.max(recording.seconds, 0.1)),
            )
          }
        />
        <button
          type="button"
          data-main=""
          className={s['round']}
          title={played.isPlaying ? words.pause : words.play}
          aria-label={played.isPlaying ? words.pause : words.play}
          onClick={toggle}
        >
          <Icon name={played.isPlaying ? PauseIcon : PlayIcon} />
        </button>
        <Waveform
          label={words.recorded(time)}
          levels={recording.levels}
          progress={played.progress}
        />
        <span className={s['time']}>{time}</span>
        <IconButton
          icon={<ResetIcon />}
          label={words.recordAgain}
          onClick={follow(() => {
            discard();
            mic.start();
          })}
        />
        <IconButton icon={<TrashIcon />} label={words.deleteRecording} onClick={follow(discard)} />
      </>
    );
  } else {
    content = (
      <Button data-main="" busy={state === 'asking'} onClick={follow(mic.start)}>
        <Icon name={MicIcon} />
        {recordLabel ?? words.record}
      </Button>
    );
  }
  return (
    <div ref={rootRef} {...lookOf(s['recorder'], look)} role="group" aria-label={label}>
      <div className={s['row']}>{content}</div>
      {error === undefined ? null : (
        <p className={s['error']} role="alert">
          {errors?.[error] ?? micWords(words)[error]}
        </p>
      )}
      <VisuallyHidden status>{said}</VisuallyHidden>
    </div>
  );
}
