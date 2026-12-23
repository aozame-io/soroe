/** How far a moment is from now, in the unit a person would say it in. */
export type Distance = { value: number; unit: Intl.RelativeTimeFormatUnit };

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
/** A year of 365.25 days, and a twelfth of it. */
const YEAR = 365.25 * DAY;
const MONTH = YEAR / 12;

/** Up to where each unit is used, from the smallest. Less than 45 seconds is `now` (0 seconds). */
const STEPS: readonly (readonly [limit: number, size: number, unit: Distance['unit']])[] = [
  [45 * MINUTE, MINUTE, 'minute'],
  [22 * HOUR, HOUR, 'hour'],
  [26 * DAY, DAY, 'day'],
  [11 * MONTH, MONTH, 'month'],
];

/**
 * The distance from `now` to `then`, both in milliseconds: negative for the past. Rounded to the unit,
 * and never 0 of a unit other than seconds.
 */
export function distanceOf(then: number, now: number): Distance {
  const diff = then - now;
  const size = Math.abs(diff);
  if (size < 45 * SECOND) return { value: 0, unit: 'second' };
  for (const [limit, unit, name] of STEPS) {
    if (size < limit)
      return { value: Math.sign(diff) * Math.max(1, Math.round(size / unit)), unit: name };
  }
  return { value: Math.sign(diff) * Math.max(1, Math.round(size / YEAR)), unit: 'year' };
}

/** How long until the words for a distance may change, in milliseconds. */
export const nextLook = (unit: Distance['unit']): number =>
  unit === 'second' || unit === 'minute' ? 15 * SECOND : 5 * MINUTE;
