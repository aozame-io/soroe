# Languages and countries

_Added after 0.0.3 ([what's new](../whats-new.md))._

## Words

Soroe UI has no text of its own, and so no language files. Where a component needs a word, for a button with only an icon or
for a screen reader, it asks for it with a prop: `closeLabel`, `openLabel`, `previousLabel`. TypeScript tells
you when one is missing.

Fill them from whatever your app uses for its texts. Labels that repeat are easier to keep in a component of your own:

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

A prop that has to put a word or a number into a sentence is a function, because the order of words differs between
languages: `removeLabel={(title) => 'Remove ' + title}`, `countText={(count) => …}`. For numbers, let
`Intl.PluralRules` choose the form.

Set `lang` on the `<html>` element. Screen readers choose their voice by it, and browsers the shapes of Chinese and
Japanese characters.

## Dates

Calendars take a `locale`. The names of the months and the days, and the first day of the week, follow from it. No
language data is loaded: the browser has it.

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

- A week begins on another day than usual? Set `weekStart`, from 0 for Sunday to 6 for Saturday
- Values are always text such as `2026-12-22` and `09:30`, whatever the user sees. They have no time zone, so
  a birthday never moves by a day
- `DateField` and `TimeField` are the fields of the browser. The order of day, month and year, and 12 or 24 hours, follow the settings of
  the user, not the language of your app

See [Dates and times](./components/dates.md) for all of them.

## Right to left

Set `dir="rtl"` on the `<html>` element. Rows, menus and the arrow keys turn around with it.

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

In your own CSS, write `margin-inline-start` instead of `margin-left`, so that your parts turn too.
