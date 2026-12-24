# 日期和时间（Dates and times）

- `DatePicker`：需要查看后决定的日子，如送货日期。可以输入，也可以从日历中选择
- `DateField`：用户已经知道的日子，如生日。只能输入
- `DateRangePicker`：从某天到某天
- `TimeField`：一天中的时间
- `Calendar` 和 `RangeCalendar`：始终展开的一个月
- `Schedule`：显示在日期和时间上的日程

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

值是文本：日期为 `2026-12-22`，时间为 `09:30`，为空或尚未填完整时为 `undefined`。请不要用 `new Date('2026-12-22')` 转成 `Date` 再转回来。那是 UTC 的零点，在美洲还是前一天。

用户看到的样子取决于 `UiProvider` 的 `locale`，请看[语言和地区](../languages.md#dates)。

加上 `native` 后，`DateField` 和 `TimeField` 会成为浏览器自带的输入框，手机上会显示系统自己的选择器。

<!-- props: DatePicker DateField TimeField DateRangePicker DateRange -->

## 从列表中选择时间或月份 {#a-time-or-a-month-from-a-list}

`TimeSelect` 在浏览器的列表里列出从 `min` 到 `max`、每隔 `step` 分钟的时间，用于营业时间或预约时段。`MonthSelect` 是一个月份列表和一个年份列表，用于不含日期的月份，例如卡片的到期月份。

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

无论哪种语言，值都是 `09:30` 和 `2026-03` 的形式，列表里的文字随语言环境变化。`MonthSelect` 的值在两个列表都选好之前是 undefined。两者都是浏览器的列表，所以在仅由 hono 在服务器上渲染的页面里也能用。

<!-- props: TimeSelect MonthSelect -->

## 一按即选的时间段 {#periods-with-one-press}

`presets` 在 `DateRangePicker` 的日历旁边列出时间段，例如[仪表盘](./dashboards.md)中的最近 7 天。按一下就选定两个日期并关闭日历。日期由你的应用计算，文字也由它提供，因为只有它知道一周或营业年度从哪天开始。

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

日历的宽度与日期的排列一致。在手机上，`fill` 让它占满所在位置的宽度。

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

## 日程表 {#a-schedule}

`Schedule` 把日程显示在对应的日期和时间上，可以看一个月、一周或一天。时间相同的日程并排显示。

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

显示的日期和视图保存在应用的状态里。没有 `onViewChange` 时只有一种视图，也没有切换按钮。时间按墙上时钟显示的样子写成 `2026-12-22T09:30`，全天的日程写成 `2026-12-22`，其 `end` 是最后一天。`Schedule` 不处理时区：由应用的代码把时间换成要显示的时区。

`onOpen` 在按下日程时调用，`onCreate` 在按下某一天的按钮或空闲的时间时调用。两者都只是通知应用的代码，由它打开 `Dialog` 或添加日程。`locale` 决定文字、一周从星期几开始、哪几天休息，以及用 12 小时制还是 24 小时制。传入 `now` 时，会在该时刻画一条线。

周视图显示 8 点到 18 点，或 `hours` 指定的时间；这之外有日程时，会延长到那个时间。在较窄的地方，月视图和周视图可以横向滚动。

### 移动日程 {#moving-an-event}

传入 `onMove` 后，日程可以移动。用鼠标可以把日程拖到另一天；在时间中还可以拖到另一个时刻，以 15 分钟为单位。用键盘时，按 Shift 和方向键移动有焦点的日程：左右移动一天，上下移动 15 分钟，在月视图中上下移动一周。全天的日程只改变日期。日程的长度不变。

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

`onMove` 会收到日程和它的新时间。由应用的代码把新时间放进日程；让日程保持原样即可拒绝移动。拖动时按 Escape 会取消移动。手指在日程上停留片刻，日程就会被提起，然后可以移动；手指立刻移动则滚动日期。请让 `onOpen` 打开的表单也能修改时间，供不能拖动的人使用。

### 改变日程的长度 {#changing-how-long-an-event-is}

传入 `onResize` 后，可以用鼠标或手指拖动时间中的日程的下边缘：结束时间以 15 分钟为单位提前或推后，开始时间不变。用键盘时，按 Alt、Shift 和上下方向键改变有焦点的日程的结束时间。全天的日程按 Alt、Shift 和左右方向键减少或增加一天。日程至少长 15 分钟，全天的日程至少一天。

`onResize` 和 `onMove` 一样，会收到日程和它的新时间，由应用的代码放进日程。上面的示例用同一个函数处理两者。下边缘很窄，所以请让 `onOpen` 打开的表单也能修改结束时间。

<!-- props: Schedule ScheduleEvent -->

<!-- translated from: e9e9bdbd8bff -->
