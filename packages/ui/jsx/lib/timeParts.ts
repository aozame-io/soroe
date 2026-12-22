/** The parts of a typed time, with 12 or 24 hours as a country has it. */
import { digitsIn, numberIn, piecesOf, type Texts, type Typing } from './typing';

const at = (hour: number): Date => new Date(Date.UTC(2026, 0, 1, hour, 30, 30));
const two = (n: number): string => String(n).padStart(2, '0');

/** How a time is typed in a locale. The value stays `21:05`. */
export function typedTime(locale: string, hasSeconds: boolean): Typing {
  const intl = new Intl.DateTimeFormat(locale, {
    timeZone: 'UTC',
    hour: '2-digit',
    minute: '2-digit',
    ...(hasSeconds ? { second: '2-digit' } : {}),
  });
  const { hourCycle } = intl.resolvedOptions();
  const isHalf = hourCycle === 'h11' || hourCycle === 'h12';
  const wordAt = (hour: number): string =>
    intl.formatToParts(at(hour)).find(({ type }) => type === 'dayPeriod')?.value ?? '';
  const digits = digitsIn(locale);
  const shown = (hour: number): number => {
    if (hourCycle === 'h12') return hour % 12 || 12;
    if (hourCycle === 'h24') return hour || 24;
    return hourCycle === 'h11' ? hour % 12 : hour;
  };
  const textsOf = (value: string): Texts => {
    if (!/^\d\d:\d\d(?::\d\d)?$/u.test(value)) return {};
    const [hour = 0, minute = 0, second = 0] = value.split(':').map(Number);
    return {
      hour: digits(shown(hour), 2),
      minute: digits(minute, 2),
      second: digits(second, 2),
      dayPeriod: hour < 12 ? 'am' : 'pm',
    };
  };
  const smallest = hourCycle === 'h11' || hourCycle === 'h23' ? 0 : 1;
  const sixty = { min: 0, max: 59, length: 2 };
  return {
    pieces: piecesOf(intl.formatToParts(at(9))),
    start: { ...textsOf('00:00:00'), hour: digits(isHalf ? shown(0) : 9, 2) },
    choices: isHalf
      ? {
          dayPeriod: [
            { id: 'am', title: wordAt(9) },
            { id: 'pm', title: wordAt(15) },
          ],
        }
      : {},
    limits: {
      hour: { min: smallest, max: smallest + (isHalf ? 11 : 23), length: 2 },
      minute: sixty,
      second: sixty,
    },
    textsOf,
    valueOf: (texts) => {
      const hour = numberIn(texts.hour);
      const minute = numberIn(texts.minute);
      const second = hasSeconds ? numberIn(texts.second) : 0;
      if (hour === undefined || minute === undefined || second === undefined) return undefined;
      if (hour > (hourCycle === 'h24' ? 24 : 23) || minute > 59 || second > 59) return undefined;
      // 15 is three in the afternoon, whatever the field says beside it
      const isPm = texts.dayPeriod === 'pm' && isHalf && hour <= 12;
      const whole = (isHalf && hour <= 12 ? hour % 12 : hour % 24) + (isPm ? 12 : 0);
      return [whole, minute, ...(hasSeconds ? [second] : [])].map(two).join(':');
    },
  };
}
