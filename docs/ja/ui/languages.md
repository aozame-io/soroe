# 言語と国

_0.0.3 より後に追加（[新着情報](../whats-new.md)）。_

## アプリの言語 {#the-language-of-your-app}

`UiProvider` の `locale` に、アプリの言語と国を渡します。日付、数字、書く向きがこれで決まります。`en` ではなく `en-GB` のように、国まで
書いてください。週の始まりは、アメリカでは日曜、イギリスでは月曜です。中の部品からは、`useUi` で変えられます。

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

描き直すのは、その言語で何かを出している部品だけです。選んだ言語を次も使うなら、`UiProvider` の `onChange` で保存し、次に `locale` として
渡してください。

`<html>` 要素にも `lang` を付けてください。ブラウザーはこれで漢字の字形を選びます。

## 言葉 {#words}

アイコンだけのボタンの名前のように、部品が自分で言う言葉が少しあります。はじめは英語です。日本語（`ja`）と簡体字中国語（`zhHans`）は、
上の例のように読み込んで使えます。アプリに入るのは、読み込んだ言語だけです。ほかの言語は自分で書きます。書かなかったものは英語のままです。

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

キーは言語タグです。`fr` はフランス語全部、`fr-CA` はカナダだけ、`zh-Hans` は簡体字中国語全部に使われます。

文の中に入る言葉は関数にします。語順は言語によって違うからです。数で形が変わる言語では、`Intl.PluralRules` に選ばせてください。

1 か所だけ違う言葉にするなら、`closeLabel` のような部品の props を使います。`label` や `title` のように、アプリにしか分からない名前は、
いつも props で渡します。

## 日付 {#dates}

カレンダーは、月と曜日の名前、数字、週末、週の始まりの曜日を `locale` に合わせて出します。言語のデータは読み込みません。ブラウザーが
持っているからです。

- 週の始まりが違うときは、`weekStart` に 0（日曜）から 6（土曜）で書きます
- 値は、画面にどう出ていても `2026-12-22` や `09:30` の形の文字列です。タイムゾーンが無いので、誕生日が 1 日ずれることはありません
- ほかの暦も `locale` に書きます。和暦は `ja-JP-u-ca-japanese`、イスラム暦は `ar-SA-u-ca-islamic-umalqura` です。値は
  `2026-12-22` のままです

`DateField` と `TimeField` は、その国の順、数字、暦、12 時間か 24 時間かで打てます。部品ごとに `locale` を渡すこともできます。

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

`NumberField` はブラウザーの欄なので、小数点の書き方はブラウザーに合います。

ほかの部品は[日付と時刻](./components/dates.md)にあります。

## 右から左に書く言語 {#right-to-left}

右から左に書く言語の `locale` を渡すと、`UiProvider` が並び、メニュー、矢印キーの向きを変えます。ページそのもののために、`<html>` 要素にも
`dir="rtl"` を付けてください。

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

自分の CSS では、`margin-left` の代わりに `margin-inline-start` を使うと、一緒に向きが変わります。

<!-- translated from: cccce77a8ce2 -->
