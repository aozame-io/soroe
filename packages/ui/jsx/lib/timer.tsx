/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { cx } from '../../src/dom';
import { Button } from '../button';
import { lookOf, type LookProps } from '../look';
import { useLocale, useWords } from './context';
import { markOf, secondsLeft } from './elapsed';
import { VisuallyHidden } from './layout';
import { formatTime, spokenTime } from './mediaTime';
import { Ring } from './progress';
import { useTimer } from './useTimer';

import s from './timer.module.css';

export type TimerProps = LookProps & {
  /** How long it runs, in seconds. Changing it sets the timer back. */
  duration: number;
  /** Its name for screen readers. Left out, `Timer` in the language of the app. */
  label?: string;
  /** How many seconds the button for more time adds. 0 leaves the button out. */
  extendBy?: number;
  /** Called once when the time is up: the place for a sound or a notification of the app. */
  onDone?: () => void;
};

/**
 * Counts down from `duration` seconds, with a ring that shows what is left. It can be paused, set
 * back and given more time. Screen readers hear how much is left at a few marks (10, 5 and 1 minute,
 * 30 and 10 seconds) and when the time is up, not each second. For a layout of your own there is
 * `useTimer`.
 */
export function Timer({ duration, label, extendBy = 60, onDone, ...look }: TimerProps) {
  const words = useWords();
  const locale = useLocale(undefined);
  const timer = useTimer({ duration, onDone });
  const { remaining, total, running, done } = timer;
  const left = secondsLeft(remaining);
  const begun = running || remaining < total;
  // One that only got more time can be set back too: `Reset` takes that away again
  const fresh = !begun && total === duration * 1000;
  const mark = running ? markOf(remaining, total) : undefined;
  const said = done
    ? words.timeUp
    : mark === undefined
      ? ''
      : words.timeLeft(spokenTime(mark, locale));
  return (
    <div {...lookOf(s['timer'], look)} role="group" aria-label={label ?? words.timer}>
      <span className={cx(s['dial'], done && s['is-done'])}>
        <Ring value={remaining} max={total} thin />
        <span className={s['left']} role="timer">
          <span aria-hidden="true">{formatTime(left, total / 1000)}</span>
          <VisuallyHidden>{spokenTime(left, locale)}</VisuallyHidden>
        </span>
      </span>
      <span className={s['actions']}>
        {running ? (
          <Button onClick={timer.pause}>{words.pause}</Button>
        ) : (
          <Button tone="primary" disabled={total === 0} onClick={timer.start}>
            {begun && !done ? words.resume : words.start}
          </Button>
        )}
        {extendBy > 0 ? (
          <Button onClick={() => timer.extend(extendBy)}>
            {/* The name is the words: `+1:00` alone is read as digits */}
            <span aria-hidden="true">+{formatTime(extendBy)}</span>
            <VisuallyHidden>{words.addTime(spokenTime(extendBy, locale))}</VisuallyHidden>
          </Button>
        ) : null}
        <Button quiet disabled={fresh} onClick={timer.reset}>
          {words.reset}
        </Button>
      </span>
      <VisuallyHidden status>{said}</VisuallyHidden>
    </div>
  );
}
