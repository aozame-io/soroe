/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { cx } from '../../src/dom';
import { lookOf, type LookProps } from '../look';
import { handAngles, pointAt, timeOfDay, zoneOf } from './clockParts';
import { useLocale } from './context';
import { VisuallyHidden } from './layout';
import { useTicks } from './ticks';

import s from './clock.module.css';

export type ClockProps = LookProps & {
  /** Digits, or a face with hands. */
  variant?: 'digital' | 'analog';
  /** The time zone it shows, by its IANA name: `Asia/Tokyo`. Left out, that of the device. */
  timeZone?: string;
  /** Shows the seconds too: as digits, or as a third hand. */
  seconds?: boolean;
  /** 12 hours with AM and PM, or 24 hours. Left out, as the country of the language does. */
  hour12?: boolean;
  /** Shows the day below the time: in another time zone it may be another day. */
  date?: boolean;
  /**
   * A fixed moment to show: a `Date`, a time in milliseconds, or text that `Date` reads. With it the
   * clock stands still, and a server writes the same as the browser. Without it, the browser's clock
   * is used and the time keeps up with it.
   */
  now?: Date | number | string;
  /** Left out, the language of the provider or of the page. */
  locale?: string;
};

const HOURS = Array.from({ length: 12 }, (_, hour) => hour);

type HandProps = { angle: number; length: number; look?: string | undefined };

function Hand({ angle, length, look }: HandProps) {
  const end = pointAt(angle, length);
  return <line className={cx(s['hand'], look)} x1="50" y1="50" x2={end.x} y2={end.y} />;
}

type FaceProps = { angles: ReturnType<typeof handAngles> | undefined; seconds: boolean };

function Face({ angles, seconds }: FaceProps) {
  return (
    <svg className={s['face']} viewBox="0 0 100 100" aria-hidden="true">
      <circle className={s['rim']} cx="50" cy="50" r="47" />
      {HOURS.map((hour) => {
        const from = pointAt(hour * 30, hour % 3 === 0 ? 36 : 40);
        const to = pointAt(hour * 30, 43);
        return (
          <line key={hour} className={s['mark']} x1={from.x} y1={from.y} x2={to.x} y2={to.y} />
        );
      })}
      {angles === undefined ? null : <Hand angle={angles.hour} length={24} />}
      {angles === undefined ? null : (
        <Hand angle={angles.minute} length={36} look={s['is-minute']} />
      )}
      {angles === undefined || !seconds ? null : (
        <Hand angle={angles.second} length={40} look={s['is-second']} />
      )}
      <circle className={s['pin']} cx="50" cy="50" r="2.5" />
    </svg>
  );
}

/**
 * The time of day, as digits or as a face with hands, in the time zone and the language asked for.
 * It ticks on the second (or the minute), together with every other clock on the page. Screen readers
 * get the time when they come to it, and are not told each change.
 */
export function Clock({
  variant = 'digital',
  timeZone,
  seconds = false,
  hour12,
  date = false,
  now,
  locale: own,
  ...look
}: ClockProps) {
  const locale = useLocale(own);
  // The browser's clock is not known on a server: the first draw is the same in both
  const tick = useTicks(now === undefined ? (seconds ? 1000 : 60_000) : undefined);
  const moment = now === undefined ? tick : new Date(now).getTime();
  const known = moment !== undefined && !Number.isNaN(moment);
  const zone = zoneOf(timeZone);
  const text = known
    ? new Intl.DateTimeFormat(locale, {
        hour: 'numeric',
        minute: '2-digit',
        second: seconds ? '2-digit' : undefined,
        hour12,
        timeZone: zone,
      }).format(moment)
    : undefined;
  const day = known
    ? new Intl.DateTimeFormat(locale, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        timeZone: zone,
      }).format(moment)
    : undefined;
  const analog = variant === 'analog';
  const hands = known && analog ? handAngles(timeOfDay(moment, zone), seconds) : undefined;
  return (
    <time
      {...lookOf(cx(s['clock'], analog && s['is-analog']), look)}
      dateTime={known ? new Date(moment).toISOString() : undefined}
    >
      {analog ? <Face angles={hands} seconds={seconds} /> : null}
      {analog ? (
        <VisuallyHidden>{text ?? ''}</VisuallyHidden>
      ) : (
        <span className={s['digits']}>{text ?? (seconds ? '--:--:--' : '--:--')}</span>
      )}
      {date ? <span className={s['date']}>{day ?? '\u00A0'}</span> : null}
    </time>
  );
}
