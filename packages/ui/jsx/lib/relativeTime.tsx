/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useState } from '#jsx';

import { useLocale } from './context';
import { distanceOf, nextLook } from './relativeParts';

export type RelativeTimeProps = {
  /** The moment: a `Date`, a time in milliseconds, or text that `Date` reads (ISO 8601). */
  date: Date | number | string;
  /**
   * The moment to count from. With it the words never change by themselves, and a server writes the
   * same as the browser. Without it, the browser's clock is used and the words keep up with it.
   */
  now?: Date | number | string;
  /** Left out, the language of the provider or of the page. */
  locale?: string;
};

const time = (moment: Date | number | string): number => new Date(moment).getTime();
/** The clock of the browser, read only after the first draw. */
const clockNow = (): number => Date.now();

/**
 * A moment as its distance from now, in the words of the language: `3 minutes ago`, `tomorrow`. The
 * exact date and time are in the `<time>` element, and show when it is pointed at.
 */
export function RelativeTime({ date, now, locale: own }: RelativeTimeProps) {
  const locale = useLocale(own);
  const then = time(date);
  // The browser's clock is not known on a server: the first draw is the same in both
  const [clock, setClock] = useState<number | undefined>(undefined);
  const from = now === undefined ? clock : time(now);
  const distance = from === undefined ? undefined : distanceOf(then, from);
  const unit = distance?.unit;
  useEffect(() => {
    if (now !== undefined) return undefined;
    setClock(clockNow());
    const timer = setInterval(() => setClock(clockNow()), nextLook(unit ?? 'second'));
    return () => clearInterval(timer);
  }, [now, unit]);
  if (Number.isNaN(then)) return null;
  const iso = new Date(then).toISOString();
  return (
    <time
      dateTime={iso}
      title={
        clock === undefined
          ? undefined
          : new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeStyle: 'short' }).format(then)
      }
    >
      {distance === undefined
        ? iso.slice(0, 10)
        : new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(
            distance.value,
            distance.unit,
          )}
    </time>
  );
}
