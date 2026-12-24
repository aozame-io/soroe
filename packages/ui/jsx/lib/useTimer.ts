/** A timer that counts down, as a hook: for an app that draws its own. `Timer` is built on it. */
import { useEffect, useRef, useState } from '#jsx';

import { IDLE, originOf, paused, remainingAt, started, type Run } from './elapsed';
import { clock, useTicks } from './ticks';

export type TimerOptions = {
  /** How long it runs, in seconds. Changing it sets the timer back. */
  duration: number;
  /** Called once when the time is up: the place for a sound or a notification of the app. */
  onDone?: (() => void) | undefined;
};

export type TimerState = {
  /** What is left, in milliseconds. */
  remaining: number;
  /** The whole time, with what was added, in milliseconds. */
  total: number;
  running: boolean;
  /** The time is up. `start` begins again from the whole time. */
  done: boolean;
  start: () => void;
  pause: () => void;
  /** Back to the whole time it was given, standing still. */
  reset: () => void;
  /** Gives it more seconds. One that was done runs on. */
  extend: (seconds: number) => void;
};

/** The longest timeout there is, about 24.8 days: a browser runs a longer one at once. */
const LONGEST = 2 ** 31 - 1;

type Counting = { run: Run; total: number; done: boolean };

const fresh = (duration: number): Counting => ({
  run: IDLE,
  total: Math.max(0, duration) * 1000,
  done: false,
});

/**
 * The time that is left of `duration` seconds. As `useStopwatch`, it reads the clock and counts no
 * ticks, so it ends at the right moment in a tab in the back too (the browser may call `onDone` up
 * to a second late there, a minute after a long while).
 */
export function useTimer({ duration, onDone }: TimerOptions): TimerState {
  const [state, setState] = useState<Counting>(() => fresh(duration));
  const { run, total, done } = state;
  const running = run.since !== undefined;
  const doneRef = useRef(onDone);
  const givenRef = useRef(duration);
  const tick = useTicks(running ? 1000 : undefined, originOf(run));

  useEffect(() => {
    doneRef.current = onDone;
  });
  useEffect(() => {
    if (givenRef.current === duration) return;
    givenRef.current = duration;
    setState(fresh(duration));
  }, [duration]);
  // Its own timeout for the end: a tick comes only at whole seconds of the display
  useEffect(() => {
    if (run.since === undefined) return undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const look = (): void => {
      const at = clock.now();
      const left = remainingAt(run, total, at);
      if (left > 0) {
        timer = setTimeout(look, Math.min(left, LONGEST));
        return;
      }
      setState({ run: paused(run, at), total, done: true });
      doneRef.current?.();
    };
    look();
    return () => clearTimeout(timer);
  }, [run, total]);

  return {
    remaining: done ? 0 : remainingAt(run, total, tick ?? 0),
    total,
    running,
    done,
    start: () => {
      const at = clock.now();
      setState((now) => {
        const from = now.done ? fresh(givenRef.current) : now;
        return from.total === 0 ? from : { ...from, run: started(from.run, at) };
      });
    },
    pause: () => {
      const at = clock.now();
      setState((now) => ({ ...now, run: paused(now.run, at) }));
    },
    reset: () => setState(fresh(givenRef.current)),
    extend: (seconds) => {
      const at = clock.now();
      setState((now) => {
        const more = now.total + Math.max(0, seconds) * 1000;
        if (!now.done) return { ...now, total: more };
        // What it ran is the whole time it had: it goes on from there
        return { run: { ...IDLE, before: now.total, since: at }, total: more, done: false };
      });
    },
  };
}
