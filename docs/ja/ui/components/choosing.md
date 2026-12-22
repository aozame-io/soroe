# 選ぶ（Choosing）

_0.0.3 より後に追加（[新着情報](../../whats-new.md)）。_

どれが合うかは、選ぶものの数と、いつ効くかで決まります。

- オンかオフ、すぐ効く: `Switch`
- オンかオフ、フォームで送る: `type="checkbox"` の `Choice`
- 2～5 個から 1 つ、すぐ効く: `SegmentedControl`
- 7 個くらいまでから 1 つか複数、フォームで送る: `Choices` と `Choice`
- 15 個くらいまでから 1 つ、文字だけ: `Select`
- 1 つ、アイコンや 2 行目がある: `RichSelect`。いつも開いておくなら `ListBox`
- たくさんから 1 つ: `ComboBox`
- たくさんからいくつも: `MultiSelect`
- だいたいでよい値: `Slider`、`RangeSlider`

2 つ合うなら、素朴なほうにしてください。`Select` の使い方はだれでも知っていて、スマートフォンでは専用の一覧が出ます。

## オンかオフか {#on-or-off}

```tsx file=src/Settings.tsx live
import { Stack, Switch } from '@soroe/ui/react';
import { useState } from 'react';

export default function Settings() {
  const [mail, setMail] = useState(true);
  return (
    <Stack>
      <Switch checked={mail} onChange={(event) => setMail(event.target.checked)}>
        Email me about new orders
      </Switch>
      <Switch disabled={!mail}>Also at the weekend</Switch>
    </Stack>
  );
}
```

<!-- props: Switch -->

## ラジオボタンとチェックボックス {#radio-buttons-and-checkboxes}

`Choice` が 1 つ分で、`Choices` がそれを並べます。まとまりの名前は [`Fieldset`](../forms.md#several-controls-one-question) で付けます。

```tsx file=src/Toppings.tsx live
import { Choice, Choices, Fieldset } from '@soroe/ui/react';
import { useState } from 'react';

const TOPPINGS = ['Cheese', 'Mushrooms', 'Olives'];

export default function Toppings() {
  const [chosen, setChosen] = useState(['Cheese']);
  return (
    <Fieldset legend="Toppings">
      <Choices inline>
        {TOPPINGS.map((name) => (
          <Choice
            key={name}
            type="checkbox"
            name="topping"
            value={name}
            checked={chosen.includes(name)}
            onChange={(on) =>
              setChosen((all) => (on ? [...all, name] : all.filter((other) => other !== name)))
            }
          >
            {name}
          </Choice>
        ))}
      </Choices>
    </Fieldset>
  );
}
```

<!-- props: Choice Choices -->

## 少しの中から 1 つ {#one-of-a-few}

```tsx file=src/Period.tsx live
import { SegmentedControl } from '@soroe/ui/react';
import { useState } from 'react';

const PERIODS = [
  { id: 'day', title: 'Day' },
  { id: 'week', title: 'Week' },
  { id: 'month', title: 'Month' },
] as const;

export default function Period() {
  const [period, setPeriod] = useState<(typeof PERIODS)[number]['id']>('week');
  return <SegmentedControl label="Period" items={PERIODS} selected={period} onSelect={setPeriod} />;
}
```

ページの表示を切り替えるなら、[`Tabs`](./navigation.md#views-of-one-page) を使ってください。

<!-- props: SegmentedControl -->

## 一覧から 1 つ {#one-out-of-a-list}

`Select` は、HTML と同じように `<option>` を受け取ります。`RichSelect` は項目のデータを受け取り、アイコン、2 行目、グループを付けられます。

```tsx file=src/Plan.tsx live=320
import { FormField, RichSelect, Select, Stack, type ListItem } from '@soroe/ui/react';
import { useState } from 'react';

const PLANS: ListItem[] = [
  { id: 'free', title: 'Free', description: 'For one person' },
  { id: 'team', title: 'Team', description: 'Up to 20 people' },
  { id: 'company', title: 'Company', description: 'With single sign-on' },
];

export default function Plan() {
  const [plan, setPlan] = useState<string>();
  return (
    <Stack>
      <FormField label="Country">
        {(control) => (
          <Select {...control} name="country" defaultValue="jp">
            <option value="ca">Canada</option>
            <option value="jp">Japan</option>
            <option value="us">United States</option>
          </Select>
        )}
      </FormField>
      <FormField label="Plan">
        {(control) => (
          <RichSelect
            {...control}
            items={PLANS}
            value={plan}
            onChange={setPlan}
            placeholder="Choose one"
            name="plan"
          />
        )}
      </FormField>
    </Stack>
  );
}
```

<!-- props: Select RichSelect ListItem -->

## いつも開いている一覧 {#a-list-that-is-always-open}

```tsx file=src/Views.tsx live
import { ListBox, type ListItem } from '@soroe/ui/react';
import { useState } from 'react';

const VIEWS: ListItem[] = [
  { id: 'list', title: 'List', icon: 'docs', description: 'One below the other' },
  { id: 'grid', title: 'Grid', icon: 'grid', description: 'With pictures' },
  { id: 'map', title: 'Map', icon: 'location', description: 'Where they are', disabled: true },
];

export default function Views() {
  const [selected, setSelected] = useState(['list']);
  return <ListBox label="View" items={VIEWS} selected={selected} onChange={setSelected} />;
}
```

<!-- props: ListBox -->

## 打って探す {#find-by-typing}

`ComboBox` は 1 つ、`MultiSelect` はいくつも選べます。全角と半角、大文字と小文字は区別しません。日本語や中国語の変換中は、決まるまで待ちます。

```tsx file=src/Countries.tsx live=380
import { ComboBox, FormField, MultiSelect, Stack, type ListItem } from '@soroe/ui/react';
import { useState } from 'react';

const COUNTRIES: ListItem[] = [
  { id: 'br', title: 'Brazil' },
  { id: 'ca', title: 'Canada' },
  { id: 'fr', title: 'France' },
  { id: 'jp', title: 'Japan', keywords: 'Nippon 日本' },
  { id: 'ke', title: 'Kenya' },
  { id: 'us', title: 'United States', keywords: 'America USA' },
];

const texts = {
  items: COUNTRIES,
  placeholder: 'Type to find',
  openLabel: 'Show the list',
  countText: (count: number) => (count === 0 ? 'No results' : `${count} results`),
};

export default function Countries() {
  const [home, setHome] = useState<ListItem>();
  const [visited, setVisited] = useState<ListItem[]>([]);
  return (
    <Stack>
      <FormField label="Home">
        {(control) => <ComboBox {...control} {...texts} value={home} onChange={setHome} />}
      </FormField>
      <FormField label="Visited">
        {(control) => (
          <MultiSelect
            {...control}
            {...texts}
            value={visited}
            onChange={setVisited}
            chosenLabel="Chosen countries"
            removeLabel={(title) => `Remove ${title}`}
          />
        )}
      </FormField>
    </Stack>
  );
}
```

選べるのは一覧にあるものだけです。欄から離れると、ほかの言葉は消えます。自由に書いてもらうなら `TextField` を使ってください。

一覧がサーバーにあるなら、サーバーで探します。打った言葉は変わるたびに `onSearch` に来ます。見つかったものを `items` に渡し、探している間は
`loading` で伝えます。サーバーに聞く前に少し待ち、遅れて届いた答えは捨ててください。

```tsx file=src/PersonField.tsx
import { ComboBox, FormField, type ListItem } from '@soroe/ui/react';
import { useEffect, useState } from 'react';

export function PersonField({ find }: { find: (text: string) => Promise<ListItem[]> }) {
  const [person, setPerson] = useState<ListItem>();
  const [text, setText] = useState('');
  const [found, setFound] = useState<{ text: string; items: ListItem[] }>({ text: '', items: [] });

  useEffect(() => {
    let isLate = false;
    const timer = setTimeout(async () => {
      const items = await find(text);
      if (!isLate) setFound({ text, items });
    }, 200);
    return () => {
      isLate = true;
      clearTimeout(timer);
    };
  }, [find, text]);

  return (
    <FormField label="Person">
      {(control) => (
        <ComboBox
          {...control}
          items={found.items}
          onSearch={setText}
          loading={found.text === text ? undefined : 'Searching…'}
          value={person}
          onChange={setPerson}
          openLabel="Show the list"
          countText={(count) => (count === 0 ? 'No results' : `${count} results`)}
        />
      )}
    </FormField>
  );
}
```

`find` には、描き直しても変わらないものを渡します。部品の外に書いた関数などです。

<!-- props: ComboBox MultiSelect -->

## スライダー {#sliders}

```tsx file=src/Budget.tsx live
import { RangeSlider, Slider, Stack } from '@soroe/ui/react';
import { useState } from 'react';

export default function Budget() {
  const [volume, setVolume] = useState(40);
  const [price, setPrice] = useState<[number, number]>([20, 80]);
  return (
    <Stack>
      <Slider
        aria-label="Volume"
        value={volume}
        onChange={setVolume}
        format={(value) => `${value}%`}
      />
      <RangeSlider
        label="Price"
        endLabels={['From', 'To']}
        value={price}
        onChange={setPrice}
        step={5}
        format={(value) => `$${value}`}
      />
    </Stack>
  );
}
```

正確な数が要るなら [`NumberField`](./text-fields.md) を使ってください。

<!-- props: Slider RangeSlider -->

## 色 {#colors}

```tsx file=src/BrandColor.tsx live
import { ColorPicker } from '@soroe/ui/react';
import { useState } from 'react';

const SWATCHES = [
  { value: '#5b5bd6', title: 'Indigo' },
  { value: '#0f7b4d', title: 'Green' },
  { value: '#c2410c', title: 'Orange' },
];

export default function BrandColor() {
  const [color, setColor] = useState('#5b5bd6');
  return (
    <ColorPicker
      label="Brand color"
      value={color}
      onChange={setColor}
      partLabels={{ h: 'Hue', s: 'Saturation', v: 'Brightness', hex: 'Hex' }}
      swatches={SWATCHES}
    />
  );
}
```

<!-- props: ColorPicker -->

<!-- translated from: e3fb66cdf828 -->
