/** How a schedule writes its days and times in a language. */
import { dateOf } from './dates';

/** Formats for days, `2026-12-22`, and for times, `2026-12-22T09:30`, as they are, in no time zone. */
export function formatsOf(locale: string) {
  const intlOf = (options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' });
  const day =
    (options: Intl.DateTimeFormatOptions): ((at: string) => string) =>
    (at) =>
      intlOf(options).format(dateOf(at.slice(0, 10)));
  const clock = intlOf({ hour: 'numeric', minute: '2-digit' });
  const inMonth = intlOf({ day: 'numeric' });
  return {
    intlOf,
    long: day({ weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
    weekday: day({ weekday: 'short' }),
    /** Only the number: Japanese adds 日 to it. */
    number: (at: string): string =>
      inMonth.formatToParts(dateOf(at)).find(({ type }) => type === 'day')?.value ?? '',
    time: (at: string): string => clock.format(new Date(`${at}:00Z`)),
  };
}
