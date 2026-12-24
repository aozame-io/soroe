# 日付と時刻（Dates and times）

- `DatePicker`: 配達の日のように、見て決める日。入力することもカレンダーから選ぶこともできます
- `DateField`: 誕生日のように、分かっている日。入力するだけです
- `DateRangePicker`: ある日からある日まで
- `TimeField`: 時刻
- `Calendar` と `RangeCalendar`: いつも開いている 1 か月
- `Schedule`: 日と時間の上に並べた予定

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

## 1 回押すだけで選べる期間 {#periods-with-one-press}

`presets` は `DateRangePicker` のカレンダーの横に期間を並べます。[ダッシュボード](./dashboards.md)の「最近 7 日間」などに使います。1 回押すと初めの日と終わりの日の両方が決まり、カレンダーが閉じます。日付の計算と言葉はアプリの側で用意します。週や事業年度がいつ始まるかは、アプリにしか分からないためです。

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

カレンダーの幅は、日の並びに合わせて決まります。スマートフォンなどで置いた場所の幅いっぱいに広げるときは、`fill` を渡します。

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

## 予定表 {#a-schedule}

`Schedule` は予定を日と時間の上に並べて見せます。表示は 1 か月、1 週間、1 日の 3 つです。同じ時間の予定は横に並びます。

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

表示する日と表示の種類はアプリの状態に持ちます。`onViewChange` がなければ表示は 1 種類で、切り替えも出ません。時刻は壁の時計に見えるとおりに `2026-12-22T09:30` と書き、終日の予定は `2026-12-22` と書きます。終日の予定の `end` は最後の日です。`Schedule` はタイムゾーンを扱いません。見せたいタイムゾーンの時刻にはアプリのコードで直します。

`onOpen` は予定を押したとき、`onCreate` は日のボタンか空いている時間を押したときに呼ばれます。どちらもアプリのコードに知らせるだけなので、そこで `Dialog` を開くか、予定を足します。`locale` で、言葉、週の最初の曜日、休みの曜日、12 時間と 24 時間のどちらで書くかが決まります。`now` を渡すと、その時刻に線が引かれます。

週の表示は 8 時から 18 時までか、`hours` で決めた時間を見せます。その外に予定があれば、その時間まで広げます。幅の狭い場所では、月と週の表示は横にスクロールします。

### 予定を動かす {#moving-an-event}

`onMove` を渡すと、予定を動かせます。マウスでは予定をつかんで別の日へ動かします。時間の中では、別の時刻へも 15 分きざみで動かせます。キーボードではフォーカスのある予定を Shift と矢印キーで動かします。左右は 1 日、上下は 15 分です。月の表示では、上下は 1 週間です。終日の予定は日だけが変わります。予定の長さは変わりません。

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

`onMove` には予定とその新しい時刻が渡されます。アプリのコードで予定に入れます。予定をそのままにすれば、動かすのを断れます。つかんでいる間に Escape を押すと、動かさずに終わります。予定の上に少しのあいだ指を置くと、予定が持ち上がり、そのまま動かせます。すぐに指を動かすと、日がスクロールします。つかんで動かせない人のために、`onOpen` で開くフォームでも時刻を変えられるようにしてください。

### 予定の長さを変える {#changing-how-long-an-event-is}

`onResize` を渡すと、時間の中の予定の下の端をマウスか指でつかめます。終わりの時刻が 15 分きざみで前後に動き、始まりの時刻は変わりません。キーボードではフォーカスのある予定の終わりを Alt と Shift と上下の矢印キーで動かします。終日の予定は Alt と Shift と左右の矢印キーで 1 日ずつ短く、または長くなります。予定は 15 分より短くならず、終日の予定は 1 日より短くなりません。

`onResize` には、`onMove` と同じく予定とその新しい時刻が渡されます。アプリのコードで予定に入れます。上のサンプルは、どちらも同じ関数で受けています。下の端は細いので、`onOpen` で開くフォームでも終わりの時刻を変えられるようにしてください。

<!-- props: Schedule ScheduleEvent -->

<!-- translated from: e9e9bdbd8bff -->
