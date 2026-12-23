/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { cx } from '../../src/dom';
import { weekdayOf, weekendOf } from './dates';
import { formatsOf } from './scheduleFormats';
import { Add, Chip, DayNumber, type ScheduleEvent, type ViewProps } from './scheduleParts';
import {
  atMinutes,
  boxOf,
  dayPart,
  eventsOn,
  hoursFor,
  inLanes,
  isWholeDay,
  lastDayOf,
  minutesOf,
  segmentsOn,
  slotAt,
} from './scheduleTimes';

import s from './schedule.module.css';

type WeekViewProps<E extends ScheduleEvent> = ViewProps<E> & {
  days: readonly string[];
  hours: readonly [number, number];
  /** `2026-12-22T09:30`: a line marks it. */
  now: string | undefined;
  allDayLabel: string;
};

type Press = Parameters<NonNullable<ViewProps<ScheduleEvent>['moving']>['onGripDown']>[0];
type Click = { target: EventTarget | null; currentTarget: EventTarget | null; clientY: number };

const percent = (share: number): string => `${String(Math.round(share * 1000) / 1000)}%`;

/** Days side by side, each with its whole days on top and its hours below. */
export function WeekView<E extends ScheduleEvent>(props: WeekViewProps<E>) {
  const { locale, events, days, today, now, onOpen, onCreate, goTo, allDayLabel, moving } = props;
  const format = formatsOf(locale);
  const weekend = weekendOf(locale);
  const timed = days.map((day) => segmentsOn(events, day));
  const hours = hoursFor(timed.flat(), props.hours);
  const [first, last] = hours;
  const count = last - first;
  const marks = Array.from({ length: count - 1 }, (_hour, i) => first + i + 1);
  const hourText = format.intlOf({ hour: 'numeric' });
  const height = { height: `${String(count * 3)}rem` };
  const topOf = (hour: number): { top: string } => ({
    top: percent(((hour - first) / count) * 100),
  });
  /** A press on a free hour asks for an event of one hour there. */
  const onSlot = (e: Click, day: string): void => {
    if (e.target !== e.currentTarget || !(e.currentTarget instanceof HTMLElement)) return;
    const { top, height: all } = e.currentTarget.getBoundingClientRect();
    const from = slotAt(all === 0 ? 0 : (e.clientY - top) / all, hours);
    onCreate?.({
      start: atMinutes(day, from),
      end: atMinutes(day, Math.min(from + 60, last * 60)),
    });
  };
  return (
    <div className={cx(s['week'], days.length === 1 && s['is-single'])}>
      <div className={s['gutter']} aria-hidden="true">
        <div className={s['corner']} />
        <div className={s['whole']}>{allDayLabel}</div>
        <div className={s['hours']} style={height}>
          {marks.map((hour) => (
            <span key={hour} className={s['hour']} style={topOf(hour)}>
              {hourText.format(new Date(Date.UTC(2026, 0, 1, hour)))}
            </span>
          ))}
        </div>
      </div>
      {days.map((day, i) => {
        const long = format.long(day);
        const isNow = now !== undefined && dayPart(now) === day;
        const minutes = isNow ? minutesOf(now) : -1;
        return (
          <section
            key={day}
            className={cx(s['day'], weekend.includes(weekdayOf(day)) && s['is-weekend'])}
            aria-label={long}
            data-day={day}
          >
            <div className={s['corner']}>
              <span className={s['weekday']}>{format.weekday(day)}</span>
              <DayNumber
                day={day}
                long={long}
                isToday={day === today}
                onGo={goTo && days.length > 1 ? () => goTo(day, 'day') : undefined}
              >
                {format.number(day)}
              </DayNumber>
              <Add
                label={props.addLabel(long)}
                onAdd={onCreate ? () => onCreate({ start: day, end: day }) : undefined}
              />
            </div>
            <ul className={cx(s['whole'], s['list'])} aria-label={allDayLabel}>
              {eventsOn(events, day)
                .filter(isWholeDay)
                .map((event) => (
                  <li key={event.id}>
                    <Chip event={event} onOpen={onOpen} moving={moving}>
                      {event.title}
                    </Chip>
                  </li>
                ))}
            </ul>
            <ul
              className={cx(s['hours'], onCreate !== undefined && s['is-free'])}
              style={height}
              data-minutes={count * 60}
              {...(onCreate === undefined ? {} : { onClick: (e: Click) => onSlot(e, day) })}
            >
              {marks.map((hour) => (
                <li key={hour} className={s['line']} style={topOf(hour)} aria-hidden="true" />
              ))}
              {inLanes(timed[i] ?? []).map((laid) => {
                const { event, lane, lanes } = laid;
                const box = boxOf(laid, hours);
                const from = dayPart(event.start) === day ? format.time(event.start) : '';
                const to = dayPart(event.end) === day ? format.time(event.end) : '';
                const across = {
                  insetInlineStart: percent((lane / lanes) * 100),
                  width: percent(100 / lanes),
                };
                const grown = moving?.resized?.id === event.id ? moving.resized.y : 0;
                const isLast = lastDayOf(event) === day;
                return (
                  <li key={event.id}>
                    <Chip
                      event={event}
                      onOpen={onOpen}
                      moving={moving}
                      className={cx(s['is-timed'], laid.to - laid.from < 60 && s['is-short'])}
                      style={{
                        top: percent(box.top),
                        height:
                          grown === 0
                            ? percent(box.height)
                            : `calc(${percent(box.height)} + ${String(grown)}px)`,
                        ...across,
                      }}
                    >
                      <span className={s['name']}>{event.title} </span>
                      <span className={s['time']}>{`${from} – ${to}`.trim()}</span>
                    </Chip>
                    {moving?.canResize === true && isLast ? (
                      <div
                        className={s['grip']}
                        style={{ top: percent(box.top + box.height), ...across }}
                        aria-hidden="true"
                        onPointerDown={(e: Press) => moving.onGripDown(e, event)}
                      />
                    ) : undefined}
                  </li>
                );
              })}
              {minutes >= first * 60 && minutes <= last * 60 ? (
                <li className={s['now']} style={topOf(minutes / 60)} aria-hidden="true" />
              ) : undefined}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
