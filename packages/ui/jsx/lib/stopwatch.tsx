/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useState } from '#jsx';

import { Button } from '../button';
import { lookOf, type LookProps } from '../look';
import { useLocale, useWords } from './context';
import { formatElapsed, type Precision } from './elapsed';
import { VisuallyHidden } from './layout';
import { spokenTime } from './mediaTime';
import { useStopwatch } from './useStopwatch';

import s from './stopwatch.module.css';

export type StopwatchProps = LookProps & {
  /** Its name for screen readers. Left out, `Stopwatch` in the language of the app. */
  label?: string;
  /** How fine the time is shown: `1:05`, `1:05.3` or `1:05.32`. */
  precision?: Precision;
  /** Without the lap button and the list of laps. */
  noLaps?: boolean;
  /** Called at each lap with how long it took and the time since the start, in milliseconds. */
  onLap?: (lap: number, total: number) => void;
};

/**
 * Counts the time up from zero, with pauses and laps. The time is the difference to the moment it
 * was started, so it is right after the tab was in the back. Screen readers are told each lap, and
 * not each tick. For a layout of your own there is `useStopwatch`.
 */
export function Stopwatch({
  label,
  precision = 'centisecond',
  noLaps = false,
  onLap,
  ...look
}: StopwatchProps) {
  const words = useWords();
  const locale = useLocale(undefined);
  const watch = useStopwatch({ precision });
  const [said, setSaid] = useState('');
  const { elapsed, running, laps } = watch;
  const fresh = elapsed === 0 && !running;
  const totals = laps.map((_, i) => laps.slice(0, i + 1).reduce((sum, lap) => sum + lap, 0));
  const lap = (): void => {
    const ended = watch.lap();
    onLap?.(ended.lap, ended.total);
    setSaid(`${words.lapOf(laps.length + 1)}, ${formatElapsed(ended.lap, precision)}`);
  };
  return (
    <div {...lookOf(s['stopwatch'], look)} role="group" aria-label={label ?? words.stopwatch}>
      <span className={s['time']} role="timer">
        <span aria-hidden="true">{formatElapsed(elapsed, precision)}</span>
        <VisuallyHidden>{spokenTime(elapsed / 1000, locale)}</VisuallyHidden>
      </span>
      <span className={s['actions']}>
        {running ? (
          <Button onClick={watch.pause}>{words.pause}</Button>
        ) : (
          <Button tone="primary" onClick={watch.start}>
            {fresh ? words.start : words.resume}
          </Button>
        )}
        {noLaps ? null : (
          <Button disabled={!running} onClick={lap}>
            {words.lap}
          </Button>
        )}
        <Button
          quiet
          disabled={fresh}
          onClick={() => {
            watch.reset();
            setSaid('');
          }}
        >
          {words.reset}
        </Button>
      </span>
      {noLaps || laps.length === 0 ? null : (
        <ol className={s['laps']} reversed>
          {laps
            .map((took, i) => (
              // oxlint-disable-next-line react/no-array-index-key -- a lap never moves or goes away
              <li key={i} className={s['lap']}>
                <span>{words.lapOf(i + 1)}</span>
                <span className={s['took']}>{formatElapsed(took, precision)}</span>
                <span className={s['at']}>
                  <VisuallyHidden>{words.total} </VisuallyHidden>
                  {formatElapsed(totals[i] ?? 0, precision)}
                </span>
              </li>
            ))
            .toReversed()}
        </ol>
      )}
      <VisuallyHidden status>{said}</VisuallyHidden>
    </div>
  );
}
