# Dates and times

- `DatePicker`: a day that the user looks up, such as a delivery. It can be typed or chosen from a calendar
- `DateField`: a day that the user knows, such as a birthday. Only typed
- `DateRangePicker`: from one day to another
- `TimeField`: a time of the day
- `Calendar` and `RangeCalendar`: a month that is always open
- `Schedule`: events on their days and hours

```tsx file=src/Booking.tsx live=460
import {
  DateField,
  DatePicker,
  DateRangePicker,
  Fieldset,
  FormField,
  Stack,
  TimeField,
  type DateRange,
} from '@soroe/ui/react';
import { useState } from 'react';

export default function Booking() {
  const [birthday, setBirthday] = useState<string | undefined>('1990-04-01');
  const [visit, setVisit] = useState<string>();
  const [time, setTime] = useState<string | undefined>('09:30');
  const [stay, setStay] = useState<DateRange>({ start: undefined, end: undefined });
  return (
    <Stack>
      <FormField label="Birthday">
        {(control) => <DateField {...control} value={birthday} onChange={setBirthday} />}
      </FormField>
      <FormField label="Visit">
        {(control) => <DatePicker {...control} value={visit} onChange={setVisit} name="visit" />}
      </FormField>
      <FormField label="Time">
        {(control) => <TimeField {...control} value={time} onChange={setTime} />}
      </FormField>
      <Fieldset legend="Your stay">
        <DateRangePicker value={stay} onChange={setStay} />
      </Fieldset>
    </Stack>
  );
}
```

Values are text: `2026-12-22` for a day, `09:30` for a time, and `undefined` while there is none, or not yet a whole one. Do not turn them into a
`Date` with `new Date('2026-12-22')` and back. That is midnight in UTC, which is the day before in America.

What the user sees depends on the `locale` of your `UiProvider`: see [Languages and countries](../languages.md#dates).

With `native`, `DateField` and `TimeField` are the browser's own fields. A phone then shows its own picker.

<!-- props: DatePicker DateField TimeField DateRangePicker DateRange -->

## A time or a month from a list

`TimeSelect` offers the times from `min` to `max`, every `step` minutes, in a list of the browser: opening hours, a slot to book. `MonthSelect` is a list of months and a list of years, for a month without a day, such as the month a card ends.

```tsx file=src/Shop.tsx live
import { FormField, MonthSelect, Stack, TimeSelect } from '@soroe/ui/react';
import { useState } from 'react';

export default function Shop() {
  const [month, setMonth] = useState<string | undefined>(undefined);
  return (
    <Stack>
      <FormField label="Opens at">
        {(control) => (
          <TimeSelect {...control} name="opens" min="07:00" max="11:00" defaultValue="09:00" />
        )}
      </FormField>
      <FormField label="Card ends">
        {(control) => (
          <MonthSelect
            {...control}
            name="ends"
            value={month}
            onChange={setMonth}
            min="2026-12"
            max="2031-12"
          />
        )}
      </FormField>
    </Stack>
  );
}
```

The values are `09:30` and `2026-03` in every language, and the words in the lists follow the locale. The value of a `MonthSelect` is undefined until both lists have a choice. Both are lists of the browser, so they also work on a page that hono draws on the server alone.

<!-- props: TimeSelect MonthSelect -->

## Periods with one press

`presets` puts periods beside the calendar of a `DateRangePicker`, such as the last 7 days in a [dashboard](./dashboards.md). One press takes both days and closes the calendar. Your app works out the days and writes the words, because only it knows when its week or its business year begins.

```tsx file=src/Period.tsx live=420
import { DateRangePicker, type DateRange } from '@soroe/ui/react';
import { useState } from 'react';

const TODAY = '2026-12-22';
const presets = [
  { label: 'Last 7 days', value: { start: '2026-12-16', end: TODAY } },
  { label: 'Last 30 days', value: { start: '2026-11-23', end: TODAY } },
  { label: 'This month', value: { start: '2026-12-01', end: TODAY } },
];

export default function Period() {
  const [period, setPeriod] = useState<DateRange>({ start: '2026-12-16', end: TODAY });
  return (
    <DateRangePicker
      value={period}
      onChange={setPeriod}
      presets={presets}
      today={TODAY}
      max={TODAY}
    />
  );
}
```

<!-- props: RangePreset -->

## Days that cannot be chosen

`min` and `max` set the first and the last day. `isOff` turns off single days:

```tsx file=src/Appointment.tsx live
import { Calendar } from '@soroe/ui/react';
import { useState } from 'react';

const TAKEN = new Set(['2026-12-24', '2026-12-25']);
const isWeekend = (day: string) => [0, 6].includes(new Date(`${day}T00:00Z`).getUTCDay());

export default function Appointment() {
  const [day, setDay] = useState<string>();
  return (
    <Calendar
      today="2026-12-22"
      min="2026-12-22"
      max="2027-03-31"
      isOff={(date) => TAKEN.has(date) || isWeekend(date)}
      value={day}
      onChange={setDay}
    />
  );
}
```

They cannot be chosen in the calendar, but they can still be typed into a `DatePicker`. Check the value, and show an `error` in its `FormField`.

Without `today`, a calendar marks the day of the device. If your server draws the page, give it the day of the
user, because the server may be in another time zone: `today={todayIn('Asia/Tokyo')}`.

A calendar is as wide as its days. On a phone, `fill` makes it as wide as the place it is in.

<!-- props: Calendar RangeCalendar -->

## Holidays

There is no list of holidays in Soroe UI, because they differ by country and change. Give the ones you know with `noteOf`.
The day gets a dot, and its note is shown below the calendar and read by screen readers:

```tsx file=src/Holidays.tsx live
import { Calendar } from '@soroe/ui/react';
import { useState } from 'react';

const HOLIDAYS: Record<string, string> = {
  '2026-12-25': 'Christmas Day',
  '2026-12-28': 'Boxing Day (substitute day)',
};

export default function Holidays() {
  const [day, setDay] = useState<string>();
  return (
    <Calendar
      locale="en-GB"
      today="2026-12-22"
      noteOf={(date) => HOLIDAYS[date]}
      value={day}
      onChange={setDay}
    />
  );
}
```

## Keys in a calendar

- Arrows: a day or a week further
- Home and End: the first and the last day of the week
- Page Up and Page Down: a month back and on; with Shift, a year
- Enter or Space: choose the day

## A schedule

`Schedule` shows events on their days and hours: a month, a week, or one day. Events of the same time stand side by side.

```tsx file=src/TeamSchedule.tsx live=620
import { Schedule, type ScheduleEvent, type ScheduleView } from '@soroe/ui/react';
import { useState } from 'react';

const events: ScheduleEvent[] = [
  { id: 'a', title: 'Standup', start: '2026-12-21T09:30', end: '2026-12-21T10:00' },
  { id: 'b', title: 'Design review', start: '2026-12-22T10:00', end: '2026-12-22T11:30' },
  {
    id: 'c',
    title: 'Call Ada',
    start: '2026-12-22T10:30',
    end: '2026-12-22T11:00',
    tone: 'warning',
  },
  { id: 'd', title: 'Holiday', start: '2026-12-24', end: '2026-12-25', tone: 'success' },
];

export default function TeamSchedule() {
  const [day, setDay] = useState('2026-12-22');
  const [view, setView] = useState<ScheduleView>('week');
  return (
    <Schedule
      label="Team"
      events={events}
      day={day}
      onDayChange={setDay}
      view={view}
      onViewChange={setView}
      today="2026-12-22"
    />
  );
}
```

The day that is shown and the view are in your state. Without `onViewChange` there is one view and no switch. A time is written as a clock on the wall shows it, `2026-12-22T09:30`, and whole days as `2026-12-22`, where `end` is the last of them. `Schedule` knows no time zones: your code turns the times into the zone it shows.

`onOpen` is a press on an event. `onCreate` is a press on the button of a day, or on a free hour. Both only tell your code: it opens a `Dialog`, or adds the event. `locale` says the words, the day a week begins with, the days off, and 12 or 24 hours. `now` draws a line at the time it is.

The week shows the hours from 8 to 18, or those of `hours`, and more where an event is outside them. In a narrow place the month and the week scroll sideways.

### Moving an event

With `onMove`, the events can be moved. A mouse drags one to another day, and among the hours also to another time, in quarters of an hour. With the keyboard, Shift and an arrow key move the event that has the focus: left and right by a day, up and down by a quarter of an hour, or by a week in the month. Whole days only change their day. An event stays as long as it was.

```tsx file=src/MovableSchedule.tsx live=560
import { Schedule, type ScheduleEvent } from '@soroe/ui/react';
import { useState } from 'react';

export default function MovableSchedule() {
  const [day, setDay] = useState('2026-12-22');
  const [events, setEvents] = useState<ScheduleEvent[]>([
    { id: 'a', title: 'Standup', start: '2026-12-21T09:30', end: '2026-12-21T10:00' },
    { id: 'b', title: 'Design review', start: '2026-12-22T10:00', end: '2026-12-22T11:30' },
    { id: 'c', title: 'Holiday', start: '2026-12-24', end: '2026-12-25', tone: 'success' },
  ]);
  const take = (changed: ScheduleEvent, times: { start: string; end: string }) =>
    setEvents(events.map((event) => (event.id === changed.id ? { ...event, ...times } : event)));
  return (
    <Schedule
      label="Team"
      events={events}
      day={day}
      onDayChange={setDay}
      view="week"
      today="2026-12-22"
      onMove={take}
      onResize={take}
    />
  );
}
```

`onMove` gets the event and its new times. Your code puts them into the event, or leaves the event as it is to refuse the move. Escape ends a drag without a move. A finger that rests on an event for a moment lifts it and then moves it. A finger that moves at once scrolls the days. For people who cannot drag, let the form that `onOpen` opens change the times.

### Changing how long an event is

With `onResize`, an event among the hours has a lower edge to drag, with a mouse or a finger: it ends earlier or later, in quarters of an hour, and begins when it did. With the keyboard, Alt, Shift and the up or down arrow do the same for the event that has the focus. For whole days, Alt, Shift and the left or right arrow take a day away or add one. An event stays a quarter of an hour long at least, and whole days one day.

`onResize` gets the event and its new times, as `onMove` does, and your code puts them into the event: the sample above takes both in the same way. The edge is narrow, so let the form that `onOpen` opens change the end too.

<!-- props: Schedule ScheduleEvent -->
