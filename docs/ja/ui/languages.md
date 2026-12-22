# 言語と国

_0.0.3 より後に追加（[新着情報](../whats-new.md)）。_

## 言葉 {#words}

Soroe UI は自分の文言を持たないので、言語のファイルもありません。アイコンだけのボタンや読み上げソフトのために言葉が要る所では、
`closeLabel`、`openLabel`、`previousLabel` のような props で受け取ります。足りなければ TypeScript が教えてくれます。

渡す文言は、アプリがふだん使っている仕組みから取ってください。同じ文言を何度も渡すなら、自分の部品にまとめると楽です。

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

言葉や数を文の中に入れる props は、関数で受け取ります。語順は言語によって違うからです。例: `removeLabel={(title) => 'Remove ' + title}`、
`countText={(count) => …}`。数で形が変わる言語では、`Intl.PluralRules` に選ばせてください。

`<html>` 要素に `lang` を付けてください。読み上げソフトはこれで声を選び、ブラウザーは漢字の字形を選びます。

## 日付 {#dates}

カレンダーは `locale` を受け取ります。月と曜日の名前、数字、週末、週の始まりの曜日は、これで決まります。言語のデータは
読み込みません。ブラウザーが持っているからです。`en` ではなく `en-GB` のように、国まで書いてください。週の始まりは、
アメリカでは日曜、イギリスでは月曜です。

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

- 週の始まりが違うときは、`weekStart` に 0（日曜）から 6（土曜）で書きます
- 値は、画面にどう出ていても `2026-12-22` や `09:30` の形の文字列です。タイムゾーンが無いので、誕生日が 1 日ずれることはありません
- ほかの暦も `locale` に書きます。和暦は `ja-JP-u-ca-japanese`、イスラム暦は `ar-SA-u-ca-islamic-umalqura` です。値は
  `2026-12-22` のままです

`DateField` と `TimeField` に `locale` を渡すと、その国の順、数字、暦、12 時間か 24 時間かで打てます。渡さないとブラウザーの欄に
なり、アプリの言語ではなく、使う人の設定に合います。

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

`Pagination` と `ColorPicker` は、数字のために `locale` を受け取ります。`NumberField` はブラウザーの欄なので、小数点の書き方は
ブラウザーに合います。

ほかの部品は[日付と時刻](./components/dates.md)にあります。

## 右から左に書く言語 {#right-to-left}

`<html>` 要素に `dir="rtl"` を付けます。並び、メニュー、矢印キーの向きが合わせて変わります。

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

自分の CSS では、`margin-left` の代わりに `margin-inline-start` を使うと、一緒に向きが変わります。

<!-- translated from: 3a31ce74fcc6 -->
