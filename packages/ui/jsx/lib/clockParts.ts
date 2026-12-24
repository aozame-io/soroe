/** What a clock shows of a moment: the time of day in a time zone, and where its hands point. */

export type TimeOfDay = { hours: number; minutes: number; seconds: number };

/** A time zone as `Intl` takes it, or undefined for the zone of the device: also for a name it does not know. */
export function zoneOf(timeZone: string | undefined): string | undefined {
  if (timeZone === undefined) return undefined;
  try {
    return new Intl.DateTimeFormat('en', { timeZone }).resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

/** The time of day of a moment (milliseconds) in a time zone, on a clock of 24 hours. */
export function timeOfDay(moment: number, timeZone: string | undefined): TimeOfDay {
  const parts = new Intl.DateTimeFormat('en', {
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hourCycle: 'h23',
    timeZone: zoneOf(timeZone),
  }).formatToParts(moment);
  const read = (type: string): number =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);
  return { hours: read('hour') % 24, minutes: read('minute'), seconds: read('second') };
}

/** The angle of each hand in degrees, clockwise from 12. Without seconds, the minute hand stands on its minute. */
export function handAngles(
  { hours, minutes, seconds }: TimeOfDay,
  withSeconds: boolean,
): { hour: number; minute: number; second: number } {
  const minute = withSeconds ? minutes + seconds / 60 : minutes;
  return { hour: ((hours % 12) + minute / 60) * 30, minute: minute * 6, second: seconds * 6 };
}

/**
 * The point at `length` from the middle of a face of 100 by 100, at an angle in degrees. Two digits
 * after the point, so that a server and a browser write the same text.
 */
export function pointAt(angle: number, length: number): { x: string; y: string } {
  const turn = (angle * Math.PI) / 180;
  return {
    x: (50 + length * Math.sin(turn)).toFixed(2),
    y: (50 - length * Math.cos(turn)).toFixed(2),
  };
}

export type CountdownParts = { days: number; hours: number; minutes: number; seconds: number };

/** What is left until a moment, as days and a time. Rounded up to the second; past it, all zero. */
export function untilParts(to: number, now: number): CountdownParts {
  const left = Math.max(0, Math.ceil((to - now) / 1000));
  return {
    days: Math.floor(left / 86_400),
    hours: Math.floor(left / 3600) % 24,
    minutes: Math.floor(left / 60) % 60,
    seconds: left % 60,
  };
}

export type CountdownUnit = 'day' | 'hour' | 'minute' | 'second';

const unitFormat = (locale: string, unit: CountdownUnit): Intl.NumberFormat =>
  new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'long' });

/** The name of a unit for a number, in the language: `days` for 3, `day` for 1. */
export function unitName(value: number, unit: CountdownUnit, locale: string): string {
  const parts = unitFormat(locale, unit).formatToParts(value);
  return parts.find((part) => part.type === 'unit')?.value.trim() ?? unit;
}

/** Some numbers with their units in words, for a screen reader: `3 days, 4 hours`. */
export function spokenUnits(
  values: readonly (readonly [value: number, unit: CountdownUnit])[],
  locale: string,
): string {
  const texts = values.map(([value, unit]) => unitFormat(locale, unit).format(value));
  return new Intl.ListFormat(locale, { type: 'unit', style: 'long' }).format(texts);
}
