/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ChevronLeftIcon, ChevronRightIcon } from '#icons';
import { useEffect, useId, useRef, useState } from '#jsx';

import { cx } from '../../src/dom';
import { ariaBool } from '../aria';
import { IconButton } from '../button';
import { takeKey, type ListKeyEvent } from '../listNav';
import { lookOf, type LookProps } from '../look';
import { addMonths, calendarOf, dayAt, monthStart, weeksOf } from './calendars';
import { useLocale, useWords } from './context';
import {
  dateOf,
  directionOf,
  localToday,
  weekdayOf,
  weekendOf,
  weekStartOf,
  within,
  type Weekday,
} from './dates';

import s from './calendar.module.css';

/** What both calendars take. */
export type MonthProps = Omit<LookProps, 'size'> & {
  /**
   * The language and the country: `ja-JP`. They say the words, the digits, the day a week begins with,
   * the days off and the calendar. Left out, it is that of the provider, or of the page. Another calendar is asked for as `ja-JP-u-ca-japanese`.
   */
  locale?: string;
  /** `Previous month` */
  previousLabel?: string;
  /** `Next month` */
  nextLabel?: string;
  /** The first and the last day that can be chosen: `2026-12-22`. */
  min?: string | undefined;
  max?: string | undefined;
  /** Whether a day cannot be chosen, such as one that is taken. */
  isOff?: ((day: string) => boolean) | undefined;
  /** The day a week begins with, 0 for Sunday. Else as usual in the country. */
  weekStart?: Weekday;
  /** For a page that is drawn on a server, which may be a day ahead of the user: see `todayIn`. */
  today?: string;
  /** What is special about a day, such as the name of a holiday. It gets a dot, and is written below. */
  noteOf?: ((day: string) => string | undefined) | undefined;
};

type OwnProps = {
  fill?: boolean | undefined;
  /** The day whose month shows first. */
  first: string | undefined;
  isSelected: (day: string) => boolean;
  /** Whether the first or the last of the selected days. */
  isEnd?: (day: string) => boolean;
  onChoose: (day: string) => void;
  /** The pointer or the keys came to a day. */
  onReach?: (day: string) => void;
};

/** One month as a grid. The focus is on one day at a time, and the arrows move it. */
export function Month(props: MonthProps & OwnProps) {
  const locale = useLocale(props.locale);
  const words = useWords();
  const { min, max, isOff, isSelected, isEnd = isSelected, onChoose, onReach } = props;
  const { noteOf, accent, className, style } = props;
  const { today = localToday(), weekStart = weekStartOf(locale) } = props;
  const calendar = calendarOf(locale);
  const weekend = weekendOf(locale);
  const titleId = useId();
  /** Where the reader went, and the `first` it was left from: another one from outside wins. */
  const [went, setWent] = useState<{ day: string; from: string | undefined } | undefined>(
    undefined,
  );
  const setMoved = (day: string): void => setWent({ day, from: props.first });
  const at =
    went !== undefined && went.from === props.first
      ? went.day
      : within(props.first ?? today, min, max);
  const [pointed, setPointed] = useState<string | undefined>(undefined);
  const gridRef = useRef<HTMLTableElement>(null);
  /** The day the keys went to. Its cell gets the focus once it is drawn. */
  const wantedRef = useRef('');
  useEffect(() => {
    if (wantedRef.current !== at) return;
    wantedRef.current = '';
    gridRef.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
  }, [at]);

  const intlOf = (options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' });
  const format = (options: Intl.DateTimeFormatOptions): ((day: string) => string) => {
    const intl = intlOf(options);
    return (day) => intl.format(dateOf(day));
  };
  const inMonth = intlOf({ day: 'numeric' });
  /** Only the number: Japanese adds 日 to it. */
  const numberOf = (day: string): string =>
    inMonth.formatToParts(dateOf(day)).find(({ type }) => type === 'day')?.value ?? '';
  const long = format({ weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const short = format({ month: 'short', day: 'numeric' });
  const month = format({ year: 'numeric', month: 'long' });
  const weekday = { long: format({ weekday: 'long' }), short: format({ weekday: 'short' }) };
  const canChoose = (day: string): boolean =>
    day === within(day, min, max) && isOff?.(day) !== true;
  const choose = (day: string): void => {
    setMoved(day);
    if (canChoose(day)) onChoose(day);
  };
  const turn = (count: number): void => setMoved(within(addMonths(at, count, calendar), min, max));
  const first = monthStart(at, calendar);
  const isInMonth = (day: string): boolean => monthStart(day, calendar) === first;
  /** Whether nothing of the month beside it can be chosen. */
  const isLast = (count: number): boolean =>
    isInMonth(within(addMonths(at, count, calendar), min, max));
  const onKeyDown = (e: ListKeyEvent & { currentTarget: unknown }): void => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Enter' || e.key === ' ') choose(at);
    else {
      const rtl =
        e.currentTarget instanceof Element && getComputedStyle(e.currentTarget).direction === 'rtl';
      const day = dayAt(e.key, at, { shift: e.shiftKey, rtl, weekStart, calendar });
      if (day === undefined) return;
      const to = within(day, min, max);
      if (to !== at) {
        wantedRef.current = to;
        setMoved(to);
        onReach?.(to);
      }
    }
    takeKey(e);
  };
  const weeks = weeksOf(at, weekStart, calendar);
  const heads = weeks[0] ?? [];
  // Arabic and Thai have no short names that fit
  const isLong = heads.some((day) => weekday.short(day).length > 4);
  const head = isLong ? format({ weekday: 'narrow' }) : weekday.short;
  const noted = noteOf?.(pointed ?? at);
  return (
    <div
      {...lookOf(cx(s['month'], props.fill === true && s['is-fill']), { accent, className, style })}
      lang={locale}
      dir={directionOf(locale)}
    >
      <div className={s['head']}>
        <IconButton
          className={s['previous']}
          icon={<ChevronLeftIcon />}
          label={props.previousLabel ?? words.previousMonth}
          aria-disabled={isLast(-1) ? 'true' : undefined}
          onClick={() => turn(-1)}
        />
        <span className={s['title']} id={titleId} aria-live="polite">
          {month(at)}
        </span>
        <IconButton
          className={s['next']}
          icon={<ChevronRightIcon />}
          label={props.nextLabel ?? words.nextMonth}
          aria-disabled={isLast(1) ? 'true' : undefined}
          onClick={() => turn(1)}
        />
      </div>
      <table
        ref={gridRef}
        className={s['grid']}
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-to-interactive-role -- 矢印で動く表（ARIA の grid）
        role="grid"
        aria-labelledby={titleId}
        onKeyDown={onKeyDown}
        onMouseLeave={() => setPointed(undefined)}
      >
        <thead>
          <tr>
            {heads.map((day) => (
              <th key={day} scope="col" aria-label={weekday.long(day)}>
                {head(day)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0]}>
              {week.map((day) =>
                isInMonth(day) ? (
                  <td
                    key={day}
                    className={cx(
                      s['day'],
                      isSelected(day) && s['is-selected'],
                      isEnd(day) && s['is-end'],
                      day === today && s['is-today'],
                      weekend.includes(weekdayOf(day)) && s['is-weekend'],
                      noteOf?.(day) !== undefined && s['is-noted'],
                    )}
                    // oxlint-disable-next-line jsx-a11y/no-redundant-roles -- 利用者の試験の getByRole は、grid の中の td を gridcell と見ない
                    role="gridcell"
                    tabIndex={day === at ? 0 : -1}
                    aria-label={[long(day), noteOf?.(day)].filter(Boolean).join(', ')}
                    aria-selected={ariaBool(isSelected(day))}
                    aria-current={day === today ? 'date' : undefined}
                    aria-disabled={canChoose(day) ? undefined : 'true'}
                    data-day={day}
                    onClick={() => choose(day)}
                    onMouseEnter={() => {
                      setPointed(day);
                      onReach?.(day);
                    }}
                  >
                    {numberOf(day)}
                  </td>
                ) : (
                  // oxlint-disable-next-line jsx-a11y/control-has-associated-label -- 隣の月の日の所は空ける
                  <td key={day} />
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {noteOf === undefined ? null : (
        // Screen readers have it in the name of the day
        <div className={s['note']} aria-hidden="true">
          {noted === undefined ? null : `${short(pointed ?? at)} ${noted}`}
        </div>
      )}
    </div>
  );
}
