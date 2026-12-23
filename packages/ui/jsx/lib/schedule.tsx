/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ChevronLeftIcon, ChevronRightIcon } from '#icons';
import { useId, useRef } from '#jsx';

import { Button, IconButton } from '../button';
import { SegmentedControl } from '../toggle';
import { calendarOf } from './calendars';
import { useLocale, useWords } from './context';
import { dateOf, directionOf, localToday, weekStartOf, type Weekday } from './dates';
import { VisuallyHidden } from './layout';
import { LoadLine } from './loadParts';
import { loadState, type LoadProps } from './loadState';
import { formatsOf } from './scheduleFormats';
import { MonthView } from './scheduleMonth';
import { useMoving } from './scheduleMoving';
import type { ScheduleEvent } from './scheduleParts';
import { daysShown, isWholeDay, stepped, type ScheduleView, type Times } from './scheduleTimes';
import { WeekView } from './scheduleWeek';

import s from './schedule.module.css';

export type { ScheduleEvent } from './scheduleParts';
export type { ScheduleView } from './scheduleTimes';

export type ScheduleProps<E extends ScheduleEvent> = LoadProps & {
  /** Whose schedule it is, for screen readers. */
  label: string;
  events: readonly E[];
  /** A day that is shown, `2026-12-22`: with its month, with its week, or alone. */
  day: string;
  onDayChange: (day: string) => void;
  view: ScheduleView;
  /** With it, there is a switch between the views, and the number of a day leads to that day. */
  onViewChange?: (view: ScheduleView) => void;
  /** A press on an event: open it, in a `Dialog` for one. */
  onOpen?: (event: E) => void;
  /** A press on the button of a day, or on a free hour: add an event at these times, or ask for the rest first. */
  onCreate?: (times: { start: string; end: string }) => void;
  /**
   * With it, events are moved: dragged with a mouse, or with Shift and an arrow key. Called with the
   * event and its new times, as long as before: put them into the event, or leave it to refuse.
   */
  onMove?: (event: E, times: { start: string; end: string }) => void;
  /**
   * With it, events are made longer or shorter: at their lower edge with a pointer, or with Alt,
   * Shift and an arrow key. Called with the event and its new times, which begin as before.
   */
  onResize?: (event: E, times: { start: string; end: string }) => void;
  /** The language and the country: the words, the day a week begins with, 12 or 24 hours. */
  locale?: string;
  /** The day a week begins with, 0 for Sunday. Else as usual in the country. */
  weekStart?: Weekday;
  /** For a page that is drawn on a server, which may be a day ahead of the user: see `todayIn`. */
  today?: string;
  /** The time it is, `2026-12-22T09:30`: a line marks it in the hours. Without it there is no line. */
  now?: string;
  /** The first and the last hour of a day that always show. Events outside them add their hours. */
  hours?: readonly [number, number];
  /** How many events of a day the month shows before it counts the rest. */
  most?: number;
  /** `Today` */
  todayLabel?: string;
  /** `Previous month`, or week, or day. */
  previousLabel?: string;
  /** `Next month`, or week, or day. */
  nextLabel?: string;
  /** The name of the switch between the views: `View`. */
  viewLabel?: string;
  /** `All day` */
  allDayLabel?: string;
  /** The button of a day that adds an event: `(day) => "Add on " + day`. */
  addLabel?: (day: string) => string;
  /** The events of a day that the month does not show: `(count) => count + " more"`. */
  moreText?: (count: number) => string;
  /** Said after an event was moved or changed its length: `(title, when) => title + ", " + when`. */
  movedText?: (title: string, when: string) => string;
};

const VIEWS = ['month', 'week', 'day'] as const;
const DEFAULT_HOURS = [8, 18] as const;

/**
 * Events on their days and hours: a month, a week or one day. Events of the same time stand side by
 * side. The times are those of the clock on the wall, so the app says in which time zone it shows them.
 */
export function Schedule<E extends ScheduleEvent>(props: ScheduleProps<E>) {
  const locale = useLocale(props.locale);
  const words = useWords();
  const { label, events, day, onDayChange, view, onViewChange, onOpen, onCreate, now } = props;
  const { today = localToday(), weekStart = weekStartOf(locale), most = 3 } = props;
  const { hours = DEFAULT_HOURS, todayLabel = words.today, viewLabel = words.view } = props;
  const { allDayLabel = words.allDay, addLabel = words.addOn, moreText = words.moreEvents } = props;
  const titleId = useId();
  const state = loadState(words, props);
  const calendar = calendarOf(locale);
  const format = formatsOf(locale);
  const days = view === 'month' ? [] : daysShown(view, day, weekStart);
  const title = (): string => {
    if (view === 'month')
      return format.intlOf({ year: 'numeric', month: 'long' }).format(dateOf(day));
    if (view === 'day') return format.long(day);
    return format
      .intlOf({ year: 'numeric', month: 'short', day: 'numeric' })
      .formatRange(dateOf(days[0] ?? day), dateOf(days.at(-1) ?? day));
  };
  const names = new Intl.DisplayNames(locale, { type: 'dateTimeField' });
  /** `month` in English, where the other languages have no capital letters. */
  const nameOf = (id: ScheduleView): string => {
    const name = names.of(id === 'week' ? 'weekOfYear' : id) ?? id;
    return name.slice(0, 1).toLocaleUpperCase(locale) + name.slice(1);
  };
  const steps = {
    month: [words.previousMonth, words.nextMonth],
    week: [words.previousWeek, words.nextWeek],
    day: [words.previousDay, words.nextDay],
  }[view];
  const goTo =
    onViewChange &&
    ((to: string, next: ScheduleView): void => {
      onDayChange(to);
      onViewChange(next);
    });
  const scrollRef = useRef<HTMLDivElement>(null);
  /** The days and the times as they are read out: `Tuesday, December 22, 2026, 9:30 – 10:00 AM`. */
  const when = (times: Times): string => {
    const isWhole = isWholeDay(times);
    const [from, to] = [times.start, times.end].map(
      (at) => new Date(isWhole ? `${at}T00:00:00Z` : `${at}:00Z`),
    );
    return format
      .intlOf({ dateStyle: 'full', ...(isWhole ? {} : { timeStyle: 'short' }) })
      .formatRange(from ?? 0, to ?? 0);
  };
  const moving = useMoving({
    events,
    view,
    onMove: props.onMove,
    onResize: props.onResize,
    onShow: onDayChange,
    say: (event, times) => (props.movedText ?? words.movedEvent)(event.title, when(times)),
    rootRef: scrollRef,
  });
  const shared = { locale, events, today, onOpen, onCreate, goTo, addLabel, moving };
  return (
    <div
      className={s['schedule']}
      role="group"
      aria-label={label}
      lang={locale}
      dir={directionOf(locale)}
    >
      <div className={s['bar']}>
        <Button onClick={() => onDayChange(today)}>{todayLabel}</Button>
        <span className={s['steps']}>
          <IconButton
            className={s['step']}
            icon={<ChevronLeftIcon />}
            label={props.previousLabel ?? steps[0] ?? ''}
            onClick={() => onDayChange(stepped(view, day, -1, calendar))}
          />
          <IconButton
            className={s['step']}
            icon={<ChevronRightIcon />}
            label={props.nextLabel ?? steps[1] ?? ''}
            onClick={() => onDayChange(stepped(view, day, 1, calendar))}
          />
        </span>
        <span className={s['title']} id={titleId} aria-live="polite">
          {title()}
        </span>
        {state.isLoading ? <LoadLine state={state} inline /> : null}
        {onViewChange === undefined ? null : (
          <SegmentedControl
            label={viewLabel}
            items={VIEWS.map((id) => ({ id, title: nameOf(id) }))}
            selected={view}
            onSelect={onViewChange}
          />
        )}
      </div>
      {state.isFailed ? <LoadLine state={state} onRetry={props.onRetry} /> : null}
      <div
        className={s['scroll']}
        role="group"
        aria-labelledby={titleId}
        aria-busy={state.busy}
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- 横に長い予定表を、キーボードでも動かせるように
        tabIndex={0}
        ref={scrollRef}
      >
        {view === 'month' ? (
          <MonthView {...shared} day={day} weekStart={weekStart} most={most} moreText={moreText} />
        ) : (
          <WeekView {...shared} days={days} hours={hours} now={now} allDayLabel={allDayLabel} />
        )}
      </div>
      {moving ? <VisuallyHidden status>{moving.said}</VisuallyHidden> : null}
      {/* There from the start for an app that loads, so that the words are heard when they come */}
      {props.loading === undefined && props.error === undefined ? null : (
        <VisuallyHidden status>{state.said}</VisuallyHidden>
      )}
    </div>
  );
}
