/** Times of a sound or a video, as a player writes and says them. */

/** What stands where the time is not known: before the file is read, or a broadcast with no end. */
export const NO_TIME = '-:--';

const two = (n: number): string => String(n).padStart(2, '0');

/**
 * A time in seconds as a player writes it: `formatTime(65)` is `1:05`, and `formatTime(3725)` is
 * `1:02:05`. With the whole length as `of`, it is as wide as that: `formatTime(65, 3725)` is
 * `0:01:05`, so that the time does not jump when the hour comes. Below zero is what is left:
 * `-0:30`.
 */
export function formatTime(seconds: number, of = 0): string {
  if (!Number.isFinite(seconds)) return NO_TIME;
  const whole = Math.floor(Math.abs(seconds));
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor(whole / 60) % 60;
  const sign = seconds < 0 && whole > 0 ? '-' : '';
  const long = hours > 0 || (Number.isFinite(of) && Math.abs(of) >= 3600);
  const rest = `${long ? two(minutes) : String(minutes)}:${two(whole % 60)}`;
  return sign + (long ? `${String(hours)}:${rest}` : rest);
}

type DurationFormat = new (
  locale: string,
  options: { style: 'long' },
) => { format: (parts: Record<string, number>) => string };

/**
 * The same time in words, for a screen reader: `1 minute, 5 seconds`. Where the browser cannot say
 * it (before 2025), the digits.
 */
export function spokenTime(seconds: number, locale: string): string {
  const Format = (Intl as { DurationFormat?: DurationFormat }).DurationFormat;
  if (Format === undefined || !Number.isFinite(seconds)) return formatTime(seconds);
  const whole = Math.floor(Math.abs(seconds));
  const parts = Object.entries({
    hours: Math.floor(whole / 3600),
    minutes: Math.floor(whole / 60) % 60,
    seconds: whole % 60,
  }).filter(([, n]) => n > 0);
  try {
    // A length of nothing is written as nothing: say its 0 seconds
    if (whole === 0) {
      const unit = { style: 'unit', unit: 'second', unitDisplay: 'long' } as const;
      return new Intl.NumberFormat(locale, unit).format(0);
    }
    return new Format(locale, { style: 'long' }).format(Object.fromEntries(parts));
  } catch {
    return formatTime(seconds);
  }
}
