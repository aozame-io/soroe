/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { cx } from '../../src/dom';
import { calendarOf, monthStart, weeksOf } from './calendars';
import { weekdayOf, weekendOf, type Weekday } from './dates';
import { formatsOf } from './scheduleFormats';
import { Add, Chip, DayNumber, type ScheduleEvent, type ViewProps } from './scheduleParts';
import { dayPart, eventsOn, isLong } from './scheduleTimes';

import s from './schedule.module.css';

type MonthViewProps<E extends ScheduleEvent> = ViewProps<E> & {
  day: string;
  weekStart: Weekday;
  /** How many events of a day show before the rest is counted. */
  most: number;
  moreText: (count: number) => string;
};

/** The six weeks around a month, with the first events of each day. */
export function MonthView<E extends ScheduleEvent>(props: MonthViewProps<E>) {
  const { locale, events, day: shown, weekStart, today, most, onOpen, onCreate, goTo } = props;
  const { moving } = props;
  const calendar = calendarOf(locale);
  const weekend = weekendOf(locale);
  const format = formatsOf(locale);
  const long = format.intlOf({ weekday: 'long' });
  const weeks = weeksOf(shown, weekStart, calendar);
  const month = monthStart(shown, calendar);
  return (
    <table className={s['month']}>
      <thead>
        <tr>
          {(weeks[0] ?? []).map((day) => (
            <th key={day} scope="col" aria-label={long.format(new Date(`${day}T00:00:00Z`))}>
              {format.weekday(day)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {weeks.map((week) => (
          <tr key={week[0]}>
            {week.map((day) => {
              const all = eventsOn(events, day);
              const rest = all.length > most ? all.length - most + 1 : 0;
              const more = props.moreText(rest);
              return (
                <td
                  key={day}
                  className={cx(
                    monthStart(day, calendar) !== month && s['is-outside'],
                    weekend.includes(weekdayOf(day)) && s['is-weekend'],
                  )}
                  data-day={day}
                >
                  <div className={s['top']}>
                    <DayNumber
                      day={day}
                      long={format.long(day)}
                      isToday={day === today}
                      onGo={goTo ? () => goTo(day, 'day') : undefined}
                    >
                      {format.number(day)}
                    </DayNumber>
                    <Add
                      label={props.addLabel(format.long(day))}
                      onAdd={onCreate ? () => onCreate({ start: day, end: day }) : undefined}
                    />
                  </div>
                  <ul className={s['list']}>
                    {all.slice(0, rest > 0 ? most - 1 : most).map((event) => (
                      <li key={event.id}>
                        <Chip event={event} onOpen={onOpen} moving={moving} upDown>
                          {isLong(event) || dayPart(event.start) !== day ? null : (
                            <span className={s['time']}>{format.time(event.start)} </span>
                          )}
                          {event.title}
                        </Chip>
                      </li>
                    ))}
                    {rest > 0 ? (
                      <li>
                        {goTo === undefined ? (
                          <span className={s['more']}>{more}</span>
                        ) : (
                          <button
                            className={s['more']}
                            type="button"
                            onClick={() => goTo(day, 'day')}
                          >
                            {more}
                          </button>
                        )}
                      </li>
                    ) : undefined}
                  </ul>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
