# 语言和地区

_在 0.0.3 之后添加（[新内容](../whats-new.md)）。_

## 文字 {#words}

Soroe UI 不自带文字，因此也没有语言文件。只有图标的按钮或屏幕阅读器需要文字时，组件会通过属性要求你提供，如 `closeLabel`、`openLabel`、`previousLabel`。缺少时 TypeScript 会提醒你。

请用应用平时管理文字的方式来填写。重复出现的标签放进你自己的组件里会更方便：

```tsx file=src/AppDatePicker.tsx
import { DatePicker, type DatePickerProps } from '@soroe/ui/react';

const TEXTS = {
  en: {
    previousLabel: 'Previous month',
    nextLabel: 'Next month',
    openLabel: 'Open the calendar',
  },
  ja: {
    previousLabel: '前の月',
    nextLabel: '次の月',
    openLabel: 'カレンダーを開く',
  },
};

type Given = 'locale' | keyof (typeof TEXTS)['en'];

export function AppDatePicker({
  locale,
  ...props
}: Omit<DatePickerProps, Given> & { locale: keyof typeof TEXTS }) {
  return <DatePicker {...props} {...TEXTS[locale]} locale={locale} />;
}
```

需要把词或数字放进句子的属性是函数，因为不同语言的语序不同：`removeLabel={(title) => 'Remove ' + title}`、`countText={(count) => …}`。对于数字，请用 `Intl.PluralRules` 选择形式。

请在 `<html>` 元素上设置 `lang`。屏幕阅读器据此选择语音，浏览器据此选择汉字的字形。

## 日期 {#dates}

日历接受 `locale`。月份和星期的名称、数字、周末以及一周的第一天都由它决定。不会加载任何语言数据，因为浏览器已经自带。
请连同国家或地区一起写，用 `en-GB` 而不是 `en`：一周在美国从星期日开始，在英国从星期一开始。

```tsx file=src/Calendars.tsx live
import { Calendar, Stack } from '@soroe/ui/react';
import { useState } from 'react';

export default function Calendars() {
  const [day, setDay] = useState('2026-12-22');
  return (
    <Stack row gap="xl">
      <Calendar
        locale="en-GB"
        previousLabel="Previous month"
        nextLabel="Next month"
        value={day}
        onChange={setDay}
      />
      <div lang="ja">
        <Calendar
          locale="ja-JP"
          previousLabel="前の月"
          nextLabel="次の月"
          value={day}
          onChange={setDay}
        />
      </div>
    </Stack>
  );
}
```

- 如果一周从别的日子开始，请设置 `weekStart`，0 为星期日，6 为星期六
- 无论用户看到什么，值始终是 `2026-12-22` 和 `09:30` 这样的文本。它们没有时区，所以生日不会偏移一天
- 其他历法也写在 `locale` 中：日本年号用 `ja-JP-u-ca-japanese`，伊斯兰历用 `ar-SA-u-ca-islamic-umalqura`。值仍然是 `2026-12-22`

给 `DateField` 和 `TimeField` 传入 `locale` 后，就按当地的习惯输入：顺序、数字、历法，以及 12 或 24 小时制。不传时，它们是浏览器自带的
输入框，取决于用户的设置，而不是应用的语言。

```tsx file=src/Typed.tsx live
import { DateField, FormField, Stack, TimeField } from '@soroe/ui/react';
import { useState } from 'react';

export default function Typed() {
  const [day, setDay] = useState<string | undefined>('2026-12-22');
  const [time, setTime] = useState<string | undefined>('21:05');
  return (
    <Stack>
      <FormField label="Datum">
        {(control) => <DateField {...control} locale="de-DE" value={day} onChange={setDay} />}
      </FormField>
      <FormField label="日付">
        {(control) => (
          <DateField {...control} locale="ja-JP-u-ca-japanese" value={day} onChange={setDay} />
        )}
      </FormField>
      <FormField label="Time">
        {(control) => <TimeField {...control} locale="en-US" value={time} onChange={setTime} />}
      </FormField>
    </Stack>
  );
}
```

`Pagination` 和 `ColorPicker` 接受 `locale`，用于其中的数字。`NumberField` 是浏览器自带的输入框，所以小数点的写法取决于浏览器。

全部相关组件请看[日期和时间](./components/dates.md)。

## 从右到左 {#right-to-left}

在 `<html>` 元素上设置 `dir="rtl"`。排列、菜单和方向键都会随之反转。

```tsx file=src/RightToLeft.tsx live
import { Breadcrumbs, Button, Stack } from '@soroe/ui/react';

export default function RightToLeft() {
  return (
    <div dir="rtl" lang="ar">
      <Stack>
        <Breadcrumbs
          label="مسار التنقل"
          items={[{ title: 'الرئيسية', href: '#home' }, { title: 'الطلبات' }]}
        />
        <Stack row>
          <Button tone="primary">حفظ</Button>
          <Button>إلغاء</Button>
        </Stack>
      </Stack>
    </div>
  );
}
```

在自己的 CSS 中，请写 `margin-inline-start` 而不是 `margin-left`，这样你的部分也会一起反转。

<!-- translated from: 3a31ce74fcc6 -->
