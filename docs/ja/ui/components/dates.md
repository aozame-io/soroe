# 日付と時刻（Dates and times）

- `DatePicker`: 配達の日のように、見て決める日。入力することもカレンダーから選ぶこともできます
- `DateField`: 誕生日のように、分かっている日。入力するだけです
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

値は文字列です。日は `2026-12-22`、時刻は `09:30`、空か書きかけの間は `undefined` になります。`new Date('2026-12-22')` で `Date` に変えて戻すことは
しないでください。この `Date` は UTC の 0 時なので、アメリカでは前の日になります。

画面での表示は `UiProvider` の `locale` で変わります。[言語と国](../languages.md#dates)を見てください。

`DateField` と `TimeField` に `native` を付けると、ブラウザーの欄になります。スマートフォンでは、端末の日付や時刻の選択画面が出ます。

<!-- props: DatePicker DateField TimeField DateRangePicker DateRange -->

## 一覧から選ぶ時刻と月 {#a-time-or-a-month-from-a-list}

`TimeSelect` は `min` から `max` までの時刻を `step` 分おきに、ブラウザーの一覧に並べます。営業時間や予約の枠に使います。`MonthSelect` は月の一覧と年の一覧です。カードの有効期限のような、日の無い月に使います。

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

値はどの言語でも `09:30` と `2026-03` の形で、一覧の言葉はロケールに合わせて変わります。`MonthSelect` の値は両方の一覧を選ぶまで undefined です。どちらもブラウザーの一覧なので、hono がサーバーだけで描くページでも動きます。

<!-- props: TimeSelect MonthSelect -->

## 選べない日 {#days-that-cannot-be-chosen}

`min` と `max` で、最初と最後の日を決めます。`isOff` では、選べない日を 1 日ずつ決めます。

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

カレンダーでは選べませんが、`DatePicker` に入力することはできます。値を確かめて、`FormField` の `error` で伝えてください。

`today` が無いと、カレンダーは端末の今日に印を付けます。サーバーでページを描くなら、使う人の今日を渡してください。サーバーは別の
タイムゾーンにあるかもしれません（例: `today={todayIn('Asia/Tokyo')}`）。

<!-- props: Calendar RangeCalendar -->

## 祝日 {#holidays}

Soroe UI は祝日の一覧を持っていません。国ごとに違い、変わることもあるからです。分かっている祝日を `noteOf` で渡すと、その日に点が
付きます。祝日の名前はカレンダーの下に出て、読み上げソフトでも読まれます。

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

## カレンダーのキー操作 {#keys-in-a-calendar}

- 矢印: 1 日か 1 週間動く
- Home と End: その週の最初と最後の日
- Page Up と Page Down: 前の月と次の月。Shift と一緒なら 1 年
- Enter か Space: その日を選ぶ

<!-- translated from: d0ec39fd58e8 -->
