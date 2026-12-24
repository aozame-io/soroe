/** A stopwatch as a hook: for an app that draws its own. `Stopwatch` is built on it. */
import { useState } from '#jsx';

import {
  DRAWN_EVERY,
  elapsedAt,
  IDLE,
  lapped,
  lapTimes,
  originOf,
  paused,
  started,
  type Precision,
  type Run,
} from './elapsed';
import { clock, useTicks } from './ticks';

export type StopwatchOptions = {
  /** How fine the time is followed: it is drawn again that often. */
  precision?: Precision;
};

export type StopwatchState = {
  /** How long it has run, in milliseconds. */
  elapsed: number;
  running: boolean;
  /** How long each lap took, in milliseconds, the oldest first. */
  laps: number[];
  start: () => void;
  pause: () => void;
  /** Back to zero, standing still, with no laps. */
  reset: () => void;
  /** Ends a lap at this moment, and gives how long it took and the time since the start. */
  lap: () => { lap: number; total: number };
};

/**
 * The time since `start`, without the pauses. It is the difference of two readings of the clock, so
 * it is right after the tab was in the back or the device asleep.
 */
export function useStopwatch({ precision = 'centisecond' }: StopwatchOptions = {}): StopwatchState {
  const [run, setRun] = useState<Run>(IDLE);
  const running = run.since !== undefined;
  const tick = useTicks(running ? DRAWN_EVERY[precision] : undefined, originOf(run));
  return {
    elapsed: elapsedAt(run, tick ?? 0),
    running,
    laps: lapTimes(run.laps),
    start: () => {
      const at = clock.now();
      setRun((now) => started(now, at));
    },
    pause: () => {
      const at = clock.now();
      setRun((now) => paused(now, at));
    },
    reset: () => setRun(IDLE),
    lap: () => {
      const at = clock.now();
      const total = elapsedAt(run, at);
      setRun((now) => lapped(now, at));
      return { lap: total - (run.laps.at(-1) ?? 0), total };
    },
  };
}
