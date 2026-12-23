/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useRef, useState } from '#jsx';

import { lookOf, type LookProps } from '../look';
import { useLocale, useWords } from './context';
import { inputOf, type FieldEvent, type FieldKeyEvent } from './input';
import { formatTime, spokenTime } from './mediaTime';
import { percent } from './percent';
import { Track } from './slider';

import s from './mediaSeek.module.css';
import r from './slider.module.css';

export type MediaSeekProps = LookProps & {
  /** Where it is, in seconds. */
  time: number;
  /** How long it is, in seconds. Until that is known (0), or with no end, the line cannot be moved. */
  duration: number;
  /** Up to which second it is loaded. Drawn on the line. */
  buffered?: number;
  /**
   * Called with the time to go to: once when a drag is let go, and for each press of a key. While
   * it is dragged, only the line and the time beside it move.
   */
  onTimeChange: (time: number) => void;
  /** Its name for screen readers. Left out, `Seek` in the language of the app. */
  label?: string;
  /** How many seconds an arrow key moves it. */
  step?: number;
  /** What is written at its right end: how long it is, how much is left (`-1:20`), or no times at all. */
  times?: 'total' | 'remaining' | 'none';
  disabled?: boolean;
};

type Held = { value: number; let: boolean };

/** Which way an arrow key goes: up and to the end of the line are on. */
function wayOf(key: string, input: HTMLInputElement): number {
  if (key === 'ArrowUp') return 1;
  if (key === 'ArrowDown') return -1;
  if (key !== 'ArrowLeft' && key !== 'ArrowRight') return 0;
  const toEnd = getComputedStyle(input).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
  return key === toEnd ? 1 : -1;
}

/**
 * The line that shows where a sound or a video is, and moves it. Its values are those of `useMedia`:
 * `<MediaSeek time={state.time} duration={state.duration} onTimeChange={controls.seek} />`.
 */
export function MediaSeek({
  time,
  duration,
  buffered = 0,
  onTimeChange,
  label,
  step = 5,
  times = 'total',
  disabled = false,
  ...look
}: MediaSeekProps) {
  const words = useWords();
  const locale = useLocale(undefined);
  const [held, setHeld] = useState<Held | undefined>(undefined);
  const inputRef = useRef<HTMLInputElement>(null);
  const tellRef = useRef(onTimeChange);
  const known = Number.isFinite(duration) && duration > 0;
  const max = known ? duration : 0;
  const shown = Math.min(Math.max(held?.value ?? time, 0), max);

  useEffect(() => {
    tellRef.current = onTimeChange;
  });
  // `change` comes when a drag is let go. As a prop it would be every step of the drag in React
  useEffect(() => {
    const input = inputRef.current;
    if (input === null) return undefined;
    const letGo = (): void => {
      const value = Number(input.value);
      setHeld({ value, let: true });
      tellRef.current(value);
    };
    input.addEventListener('change', letGo);
    return () => input.removeEventListener('change', letGo);
  }, []);
  // Stays where it was let go until the player is there, and does not jump back in between
  useEffect(() => {
    setHeld((now) => (now?.let === true ? undefined : now));
  }, [time]);

  const onKeyDown = (e: FieldKeyEvent): void => {
    const input = inputRef.current;
    const way = input === null ? 0 : wayOf(e.key, input);
    if (way === 0) return;
    e.preventDefault();
    onTimeChange(Math.min(Math.max(shown + way * step, 0), max));
  };
  const spoken = (seconds: number): string => spokenTime(seconds, locale);
  return (
    <span {...lookOf(s['seek'], look)}>
      {times === 'none' ? null : (
        <span className={s['time']} aria-hidden="true">
          {formatTime(known ? shown : Number.NaN, max)}
        </span>
      )}
      <span className={r['rail']}>
        <Track from={0} to={percent(shown, 0, max)} loaded={percent(buffered, 0, max)} />
        <input
          ref={inputRef}
          className={r['input']}
          type="range"
          min={0}
          max={max}
          step={1}
          value={shown}
          disabled={disabled || !known}
          aria-label={label ?? words.seek}
          aria-valuetext={known ? words.timeOf(spoken(shown), spoken(max)) : undefined}
          onInput={(e: FieldEvent) => setHeld({ value: Number(inputOf(e)?.value), let: false })}
          onKeyDown={onKeyDown}
        />
      </span>
      {times === 'none' ? null : (
        <span className={s['time']} aria-hidden="true">
          {times === 'remaining'
            ? formatTime(known ? shown - max : Number.NaN, max)
            : formatTime(known ? max : Number.NaN)}
        </span>
      )}
    </span>
  );
}
