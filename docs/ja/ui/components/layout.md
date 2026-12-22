# レイアウト（Layout）

_0.0.3 より後に追加（[新着情報](../../whats-new.md)）。_

## 横と縦に並べる {#beside-and-below}

`Stack` は縦に、`row` を付けると横に並べます。どの部品も自分の余白（margin）を持たないので、間隔はいつもここで決まります。

```tsx file=src/PageHead.tsx live
import { Button, Heading, Muted, Stack } from '@soroe/ui/react';

export default function PageHead() {
  return (
    <Stack row align="between">
      <Stack gap="s">
        <Heading level={1}>Orders</Heading>
        <Muted>24 since Monday</Muted>
      </Stack>
      <Button tone="primary">New order</Button>
    </Stack>
  );
}
```

横の並びは、入りきらなければ次の行に折り返します。スマートフォンでもそのまま使えます。

<!-- props: Stack -->

## 列に並べる {#columns}

`Grid` は、入るだけの列を作ります。`Card` は、まとまりを囲む箱です。

```tsx file=src/Products.tsx live
import { Card, Grid, Heading, Stack } from '@soroe/ui/react';

const PRODUCTS = [
  { name: 'House blend', price: '$12' },
  { name: 'Dark roast', price: '$14' },
  { name: 'Decaf', price: '$13' },
];

export default function Products() {
  return (
    <Grid column="s">
      {PRODUCTS.map(({ name, price }) => (
        <Card key={name}>
          <Stack gap="s">
            <Heading level={3}>{name}</Heading>
            {price}
          </Stack>
        </Card>
      ))}
    </Grid>
  );
}
```

<!-- props: Grid Card -->

## 見出しと線 {#headings-and-lines}

`Heading` の大きさは `level` で決まります。見た目の大きさではなく、ページの中での位置で選んでください。`level={1}` は 1 ページに 1 つで、
途中を飛ばしません。

`Separator` は 2 つの部分の間の線です。余白や見出しのほうがよいことも多いです。

<!-- props: Heading -->

## 補足の文字 {#supporting-text}

`Muted` は、隣の文字を補う文字です。`VisuallyHidden` は、読み上げソフトだけが読み、画面には出ません。目で見れば場所や絵から分かることを、
言葉にするときに使います。

<!-- props: VisuallyHidden -->

## アイコン {#icons}

```tsx file=src/Icons.tsx live
import { Icon, Stack } from '@soroe/ui/react';

const heart = {
  svg: '<path d="M8 13.5 2.7 8.3a3.2 3.2 0 0 1 4.5-4.5l.8.8.8-.8a3.2 3.2 0 0 1 4.5 4.5Z"/>',
};

export default function Icons() {
  return (
    <Stack row>
      <Icon name="search" />
      <Icon name="cog" size="l" />
      <Icon name={heart} />
    </Stack>
  );
}
```

- アイコンは周りの文字と同じ色になり、読み上げソフトには名前がありません。隣の文字か、`IconButton` の `label` が名前になります
- 自分のアイコンは `{ svg }` で渡します。16×16 の `<svg>` の中身を、線で描いたものです。そのままページに入るので、使う人が書いた
  ものは絶対に入れないでください
- 入っているアイコンは、すべて [Soroe UI のカタログ](https://aozame-io.github.io/soroe/demo/ui/)で見られます。Soroe の画面のために描いたものなので、
  よくあるアイコンは [`@soroe/icons`](../icons.md) から使ってください

<!-- props: Icon -->

<!-- translated from: cd7de718bddf -->
