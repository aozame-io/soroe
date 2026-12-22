# 日付と時刻（Dates and times）

_0.0.3 より後に追加（[新着情報](../../whats-new.md)）。_

- `DatePicker`: 配達の日のように、見て決める日。打つことも、カレンダーから選ぶこともできます
- `DateField`: 誕生日のように、分かっている日。打つだけです
- `DateRangePicker`: ある日からある日まで
- `TimeField`: 時刻
- `Calendar` と `RangeCalendar`: いつも開いている 1 か月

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

値は文字列です。日は `2026-12-22`、時刻は `09:30`、空か書きかけの間は `undefined` になります。`new Date('2026-12-22')` で `Date` に変えて戻すことは
しないでください。これは UTC の 0 時なので、アメリカでは前の日になります。

画面にどう出るかは言語で変わります。[言語と国](../languages.md#dates)を見てください。

<!-- props: DatePicker DateField TimeField DateRangePicker DateRange -->

## 選べない日 {#days-that-cannot-be-chosen}

`min` と `max` で、最初と最後の日を決めます。`isOff` は、1 日ずつ選べなくします。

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

カレンダーでは選べませんが、`DatePicker` に打つことはできます。値を確かめて、`FormField` の `error` で伝えてください。

`today` が無いと、カレンダーは端末の今日に印を付けます。サーバーでページを描くなら、使う人の今日を渡してください。サーバーは別の
タイムゾーンにあるかもしれません。例: `today={todayIn('Asia/Tokyo')}`

<!-- props: Calendar RangeCalendar -->

## 祝日 {#holidays}

Soroe UI は祝日の一覧を持っていません。国ごとに違い、変わることもあるからです。分かっている祝日を `noteOf` で渡すと、その日に点が
付きます。名前はカレンダーの下に出て、読み上げソフトでも読まれます。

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

## カレンダーのキー操作 {#keys-in-a-calendar}

- 矢印: 1 日か 1 週間動く
- Home と End: その週の最初と最後の日
- Page Up と Page Down: 前の月と次の月。Shift と一緒なら 1 年
- Enter か Space: その日を選ぶ

<!-- translated from: 0e3ccdc9eac3 -->
