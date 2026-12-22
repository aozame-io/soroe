# Languages and countries

_Added after 0.0.3 ([what's new](../whats-new.md))._

## The language of your app

Give `UiProvider` the `locale` of your app: the language and the country. Dates, digits and the direction of writing follow from it.
Write the country too, `en-GB` and not `en`, because a week begins on Sunday in the United States and on Monday in the United Kingdom.
Change it from anywhere inside with `useUi`:

```tsx file=src/Languages.tsx live
import { Calendar, ja, SegmentedControl, Stack, UiProvider, useUi, zhHans } from '@soroe/ui/react';
import { useState } from 'react';

const LANGUAGES = [
  { id: 'en-GB', title: 'English' },
  { id: 'ja-JP', title: '日本語' },
  { id: 'zh-CN', title: '简体中文' },
];

function LanguageSwitch() {
  const { locale = 'en-GB', setLocale } = useUi();
  return (
    <SegmentedControl label="Language" items={LANGUAGES} selected={locale} onSelect={setLocale} />
  );
}

export default function Languages() {
  const [day, setDay] = useState('2026-12-22');
  return (
    <UiProvider locale="en-GB" words={{ ja, 'zh-Hans': zhHans }}>
      <Stack>
        <LanguageSwitch />
        <Calendar value={day} onChange={setDay} />
      </Stack>
    </UiProvider>
  );
}
```

Only the components that show something in the language are drawn again. To keep a choice for the next visit, save it in
`onChange` of `UiProvider`, and give it back as `locale`.

Set `lang` on the `<html>` element too. Browsers choose the shapes of Chinese and Japanese characters by it.

## Words

Some components say a few words themselves, for example the name of a button with only an icon. They are in English. Japanese (`ja`) and
Simplified Chinese (`zhHans`) are ready to import, as above, and your app carries only the ones you import. For another
language, write them yourself. What you leave out stays in English:

```tsx file=src/French.tsx
import { UiProvider, type Words } from '@soroe/ui/react';
import type { ReactNode } from 'react';

const fr: Partial<Words> = {
  close: 'Fermer',
  cancel: 'Annuler',
  previousMonth: 'Mois précédent',
  nextMonth: 'Mois suivant',
  remove: (title) => `Retirer ${title}`,
};

export function French({ children }: { children: ReactNode }) {
  return (
    <UiProvider locale="fr-FR" words={{ fr }}>
      {children}
    </UiProvider>
  );
}
```

The keys are language tags: `fr` is for all of French, `fr-CA` only for Canada, `zh-Hans` for all of Simplified Chinese.

A word that has to stand in a sentence is a function, because the order of words differs between languages. For numbers, let
`Intl.PluralRules` choose the form.

To say something else in one place, use the prop of the component, such as `closeLabel`. Names that only your app knows, such as
`label` and `title`, are always props.

## Dates

Calendars show the names of the months and the days, the digits, the weekend and the first day of the week as in the `locale`. No
language data is loaded: the browser has it.

- A week begins on another day than usual? Set `weekStart`, from 0 for Sunday to 6 for Saturday
- Values are always text such as `2026-12-22` and `09:30`, whatever the user sees. They have no time zone, so
  a birthday never moves by a day
- Another calendar is part of the `locale`: `ja-JP-u-ca-japanese` for the Japanese years, `ar-SA-u-ca-islamic-umalqura`
  for the Islamic months. The value stays `2026-12-22`

`DateField` and `TimeField` are typed the way that country does: in its order, its digits, its calendar, and with 12 or
24 hours. A component also takes a `locale` of its own:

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

`NumberField` is a field of the browser, so its decimal point follows the browser.

See [Dates and times](./components/dates.md) for all of them.

## Right to left

With the `locale` of a language that is written from right to left, `UiProvider` turns rows, menus and the arrow keys around. Set
`dir="rtl"` on the `<html>` element as well, for the page itself.

```tsx file=src/RightToLeft.tsx live
import { Breadcrumbs, Button, Stack, UiProvider } from '@soroe/ui/react';

export default function RightToLeft() {
  return (
    <UiProvider locale="ar-EG">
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
    </UiProvider>
  );
}
```

In your own CSS, write `margin-inline-start` instead of `margin-left`, so that your parts turn too.
