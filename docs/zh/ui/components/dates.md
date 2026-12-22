# 日期和时间（Dates and times）

_在 0.0.3 之后添加（[新内容](../../whats-new.md)）。_

- `DatePicker`：需要查看后决定的日子，如送货日期。可以输入，也可以从日历中选择
- `DateField`：用户已经知道的日子，如生日。只能输入
- `DateRangePicker`：从某天到某天
- `TimeField`：一天中的时间
- `Calendar` 和 `RangeCalendar`：始终展开的一个月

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

值是文本：日期为 `2026-12-22`，时间为 `09:30`，为空或尚未填完整时为 `undefined`。请不要用 `new Date('2026-12-22')` 转成 `Date` 再转回来。那是 UTC 的零点，在美洲还是前一天。

用户看到的样子取决于语言，请看[语言和地区](../languages.md#dates)。

<!-- props: DatePicker DateField TimeField DateRangePicker DateRange -->

## 不能选择的日子 {#days-that-cannot-be-chosen}

`min` 和 `max` 设置第一天和最后一天。`isOff` 可以关闭个别日子：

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

它们在日历中不能选择，但仍可以输入到 `DatePicker` 中。请检查值，并在 `FormField` 中显示 `error`。

没有 `today` 时，日历会标记设备上的今天。如果页面由服务器绘制，请传入用户所在地的今天，因为服务器可能在另一个时区：
`today={todayIn('Asia/Tokyo')}`。

<!-- props: Calendar RangeCalendar -->

## 节假日 {#holidays}

Soroe UI 不带节假日列表，因为各国不同，而且会变化。请用 `noteOf` 传入你知道的节假日。那一天会有一个圆点，名称显示在日历下方，
屏幕阅读器也会朗读：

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

## 日历中的按键 {#keys-in-a-calendar}

- 方向键：移动一天或一周
- Home 和 End：一周的第一天和最后一天
- Page Up 和 Page Down：上个月和下个月；同时按 Shift 则为一年
- Enter 或空格：选择这一天

<!-- translated from: 0e3ccdc9eac3 -->
