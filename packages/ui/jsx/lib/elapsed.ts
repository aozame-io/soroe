/**
 * How long a stopwatch or a timer has run, as a value. The time is never counted in ticks: it is the
 * difference to the moment it was started, so a tab in the background or a sleeping device loses none.
 * Every moment (`at`) is in milliseconds, as `Date.now()` gives it.
 */
import { formatTime } from './mediaTime';

export type Run = {
  /** What it ran before the last start, in milliseconds. */
  before: number;
  /** When it was last started. Undefined while it stands still. */
  since: number | undefined;
  /** How long it had run at each lap, the oldest first. */
  laps: readonly number[];
};

export const IDLE: Run = { before: 0, since: undefined, laps: [] };

/** A clock that was set back while it ran counts as no time, not as time taken away. */
export const elapsedAt = (run: Run, at: number): number =>
  run.before + (run.since === undefined ? 0 : Math.max(0, at - run.since));

export const started = (run: Run, at: number): Run =>
  run.since === undefined ? { ...run, since: at } : run;

export const paused = (run: Run, at: number): Run =>
  run.since === undefined ? run : { ...run, before: elapsedAt(run, at), since: undefined };

export const lapped = (run: Run, at: number): Run => ({
  ...run,
  laps: [...run.laps, elapsedAt(run, at)],
});

/** How long each lap took, the oldest first. Together they are the time of the last lap. */
export const lapTimes = (laps: readonly number[]): number[] =>
  laps.map((total, i) => total - (laps[i - 1] ?? 0));

/** The moment from which the whole seconds of a running one are counted: for ticks that fall on them. */
export const originOf = (run: Run): number => (run.since ?? 0) - run.before;

/** How fine a stopwatch shows its time. */
export type Precision = 'second' | 'tenth' | 'centisecond';

/** How often each is drawn again, in milliseconds. A hundredth is finer than the eye reads. */
export const DRAWN_EVERY: Record<Precision, number> = { second: 1000, tenth: 100, centisecond: 31 };

const DIGITS: Record<Precision, number> = { second: 0, tenth: 1, centisecond: 2 };

/**
 * Milliseconds as a stopwatch writes them: `formatElapsed(65_320)` is `1:05.32`. Never rounded up, so
 * that a time is not shown before it is reached.
 */
export function formatElapsed(ms: number, precision: Precision = 'centisecond'): string {
  const whole = Math.max(0, Math.floor(ms));
  const digits = DIGITS[precision];
  const base = formatTime(Math.floor(whole / 1000));
  if (digits === 0) return base;
  const part = Math.floor((whole % 1000) / 10 ** (3 - digits));
  return `${base}.${String(part).padStart(digits, '0')}`;
}

/** What is left of `total` milliseconds. */
export const remainingAt = (run: Run, total: number, at: number): number =>
  Math.max(0, total - elapsedAt(run, at));

/** The seconds a timer shows: rounded up, so that `0:00` stands only when the time is up. */
export const secondsLeft = (remaining: number): number => Math.ceil(remaining / 1000);

/** Where a timer says how much is left, in seconds. Only the ones below its whole time are said. */
const MARKS: readonly number[] = [600, 300, 60, 30, 10];

/**
 * The mark a timer has passed last: said once, when it is passed, and not each second. Undefined
 * before the first one.
 */
export function markOf(remaining: number, total: number): number | undefined {
  const left = secondsLeft(remaining);
  return MARKS.findLast((mark) => mark * 1000 < total && left <= mark);
}
