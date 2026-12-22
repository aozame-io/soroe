# Dates and times

_Added after 0.0.3 ([what's new](../../whats-new.md))._

- `DatePicker`: a day that the user looks up, such as a delivery. It can be typed or chosen from a calendar
- `DateField`: a day that the user knows, such as a birthday. Only typed
- `DateRangePicker`: from one day to another
- `TimeField`: a time of the day
- `Calendar` and `RangeCalendar`: a month that is always open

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

const calendar = {
  locale: 'en-US',
  previousLabel: 'Previous month',
  nextLabel: 'Next month',
  openLabel: 'Open the calendar',
};

export default function Booking() {
  const [birthday, setBirthday] = useState<string | undefined>('1990-04-01');
  const [visit, setVisit] = useState<string>();
  const [time, setTime] = useState<string | undefined>('09:30');
  const [stay, setStay] = useState<DateRange>({ start: undefined, end: undefined });
  return (
    <Stack>
      <FormField label="Birthday">
        {(control) => (
          <DateField {...control} locale="en-US" value={birthday} onChange={setBirthday} />
        )}
      </FormField>
      <FormField label="Visit">
        {(control) => (
          <DatePicker {...control} {...calendar} value={visit} onChange={setVisit} name="visit" />
        )}
      </FormField>
      <FormField label="Time">
        {(control) => <TimeField {...control} locale="en-US" value={time} onChange={setTime} />}
      </FormField>
      <Fieldset legend="Your stay">
        <DateRangePicker
          {...calendar}
          value={stay}
          onChange={setStay}
          endLabels={['From', 'To']}
          hints={['Choose the first day', 'Choose the last day']}
        />
      </Fieldset>
    </Stack>
  );
}
```

Values are text: `2026-12-22` for a day, `09:30` for a time, and `undefined` while there is none, or not yet a whole one. Do not turn them into a
`Date` with `new Date('2026-12-22')` and back. That is midnight in UTC, which is the day before in America.

What the user sees depends on the language: see [Languages and countries](../languages.md#dates).

<!-- props: DatePicker DateField TimeField DateRangePicker DateRange -->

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
      locale="en-US"
      previousLabel="Previous month"
      nextLabel="Next month"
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
      previousLabel="Previous month"
      nextLabel="Next month"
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
