# 语言和地区

_在 0.0.3 之后添加（[新内容](../whats-new.md)）。_

## 应用的语言 {#the-language-of-your-app}

把应用的语言和地区作为 `locale` 传给 `UiProvider`，日期、数字和书写方向都由它决定。请连同国家或地区一起写，用 `en-GB` 而不是 `en`：
一周在美国从星期日开始，在英国从星期一开始。在其内部的任何地方，都可以用 `useUi` 更改：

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

只有用该语言显示内容的组件才会重新绘制。要在下次访问时保留选择，请在 `UiProvider` 的 `onChange` 中保存，再作为 `locale` 传回。

请同时在 `<html>` 元素上设置 `lang`。浏览器据此选择汉字的字形。

## 文字 {#words}

有些组件自己带有少量文字，例如只有图标的按钮的名称。默认是英文。日文（`ja`）和简体中文（`zhHans`）可以像上面那样直接导入，应用只会包含你导入的语言。其他语言请自己编写，没有写的部分保持英文：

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

键是语言标签：`fr` 用于所有法语，`fr-CA` 只用于加拿大，`zh-Hans` 用于所有简体中文。

需要放进句子的文字是函数，因为不同语言的语序不同。对于数字，请用 `Intl.PluralRules` 选择形式。

只想在某一处换一种说法时，请使用组件的属性，如 `closeLabel`。只有你的应用才知道的名称，如 `label` 和 `title`，始终通过属性传入。

## 日期 {#dates}

日历按照 `locale` 显示月份和星期的名称、数字、周末以及一周的第一天。不会加载任何语言数据，因为浏览器已经自带。

- 如果一周从别的日子开始，请设置 `weekStart`，0 为星期日，6 为星期六
- 无论用户看到什么，值始终是 `2026-12-22` 和 `09:30` 这样的文本。它们没有时区，所以生日不会偏移一天
- 其他历法也写在 `locale` 中：日本年号用 `ja-JP-u-ca-japanese`，伊斯兰历用 `ar-SA-u-ca-islamic-umalqura`。值仍然是 `2026-12-22`

`DateField` 和 `TimeField` 按当地的习惯输入：顺序、数字、历法，以及 12 或 24 小时制。组件也可以有自己的 `locale`：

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

`NumberField` 是浏览器自带的输入框，所以小数点的写法取决于浏览器。

全部相关组件请看[日期和时间](./components/dates.md)。

## 从右到左 {#right-to-left}

`locale` 是从右到左书写的语言时，`UiProvider` 会反转排列、菜单和方向键。请同时在 `<html>` 元素上设置 `dir="rtl"`，用于页面本身。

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

在自己的 CSS 中，请写 `margin-inline-start` 而不是 `margin-left`，这样你的部分也会一起反转。

<!-- translated from: cccce77a8ce2 -->
