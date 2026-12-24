# レイアウト（Layout）

## アプリの枠 {#the-page-around-an-app}

`AppLayout` は `UiProvider` の中に 1 つ置いて、アプリ全体を囲みます。背景、文字、上のバー、横のメニューが付いてくるので、CSS を書かずに
アプリを始められます。

```tsx file=src/Shop.tsx live
import { AppLayout, Button, Heading, NavList, Stack } from '@soroe/ui/react';

const PAGES = [
  { title: 'Orders', href: '#orders', current: true },
  { title: 'Products', href: '#products' },
  { title: 'Settings', href: '#settings' },
];

export default function Shop() {
  return (
    <AppLayout
      title="Coffee shop"
      actions={<Button size="s">Sign out</Button>}
      nav={<NavList label="Pages" items={PAGES} />}
    >
      <Stack>
        <Heading level={1}>Orders</Heading>
        <p>Nothing to send today.</p>
      </Stack>
    </AppLayout>
  );
}
```

- 狭い画面では横のメニューが隠れ、ボタンで開きます。リンクで移動すると閉じます
- 中身は `<main>` に入ります。Tab キーを最初に押すと、そこへ飛ぶリンクが出ます
- `width="s"` と `center` で、ログインのフォームのような小さいもの 1 つを真ん中に置けます。`title`、`actions`、`nav` を書かなければ、バーは出ません
- スマホ向けに、下に出す主なページのバーを `tabs` に、1 つ上へ戻るリンクを `back` に渡せます。[スマホとタブレット](../phones.md#the-main-pages-at-the-bottom)で説明します

### 終わりの側のサイドパネル {#a-side-panel-at-the-end}

`aside` に渡したものは中身の横、窓の終わりの側（左から右へ書く言語では右）に並びます。選んだ行の詳細、設定、ページの見出しの一覧、チャットなどに
使います。`asideLabel` はパネルの名前で、パネルのボタンと読み上げソフトが使います。

```tsx file=src/Orders.tsx live
import { AppLayout, Button, Heading, NavList, Stack } from '@soroe/ui/react';

const PAGES = [
  { title: 'Orders', href: '#orders', current: true },
  { title: 'Products', href: '#products' },
];

export default function Orders() {
  return (
    <AppLayout
      title="Coffee shop"
      nav={<NavList label="Pages" items={PAGES} />}
      aside={
        <Stack>
          <Heading level={2}>Order 1042</Heading>
          <p>Two bags of the house blend.</p>
          <Button>Print the label</Button>
        </Stack>
      }
      asideLabel="Details"
      asideResizable
    >
      <Heading level={1}>Orders</Heading>
    </AppLayout>
  );
}
```

- バーの終わりのボタンで、パネルを閉じたり開いたりできます。閉じているあいだは、空いた場所を中身が使います
- `asideResizable` を付けると、パネルの端をドラッグして幅を 240px から 640px のあいだで変えられます。キーでは Tab で端に移り、矢印キー、Home、End を押します
- 狭い画面では、パネルは同じボタンで開く `Drawer` に入ります
- 行を押したときなど、アプリの側から開くには、`asideOpen` を自分で持ち、`onAsideOpenChange` で変えます。狭い画面では同じ値で `Drawer` が開きます。幅も `asideWidth` と `onAsideWidthChange` で同じように持てるので、次に開いたときのために保存できます
- `navCollapsible` を付けると、メニューのボタンが広い画面にも出ます。押すと横のメニューが隠れ、もう一度押すと戻ります。`navCollapsible="rail"` にすると、隠れる代わりにアイコンだけの細い列になります。`NavList` のどの項目にも `icon` を付けてください。題はアイコンの名前とツールチップになります
- `navResizable` を付けると、横のメニューの端も同じようにドラッグして、幅を 180px から 480px のあいだで変えられます。幅を持つには `navWidth` と `onNavWidthChange` を使います
- 広い画面での開け閉めにはブラウザーで動く JavaScript が要ります。hono でサーバーだけで描くときは、`asideOpen` をサーバーで決めます。たとえば URL から決められます

<!-- props: AppLayout -->

## 横と縦に並べる {#beside-and-below}

`Stack` は縦に、`row` を付けると横に並べます。どの部品も自分の余白（margin）を持たないので、間隔はいつも `Stack` で決まります。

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

## ドラッグできる線で分ける {#two-parts-with-a-line-to-drag}

`Splitter` は 2 つの部分の間に線を置きます。使う人は線をドラッグして片方を広げられます。一覧とそこで選んだもの、エディターとプレビューのような組み合わせに使います。`value` は最初の部分が取る広さをパーセントで書いた値で、アプリの側で持ちます。

```tsx file=src/Mailbox.tsx live
import { Splitter } from '@soroe/ui/react';
import { useState } from 'react';

export default function Mailbox() {
  const [share, setShare] = useState(35);
  return (
    <Splitter
      label="Messages"
      value={share}
      onChange={setShare}
      min={20}
      max={60}
      style={{ height: '200px' }}
      first={<p>The list of messages</p>}
      second={<p>The message that is chosen</p>}
    />
  );
}
```

線にはフォーカスが移ります。矢印キーで線が動き、Home と End で `min` と `max` に行きます。`label` には、線が広さを変える部分の名前を書いてください。`vertical` を付けると上下に分かれます。このときは高さを決めておきます。幅の狭い画面には 2 つを並べる場所が無いので、1 つずつ見せてください。

<!-- props: Splitter -->

## カードの部分 {#the-parts-of-a-card}

`title`・`actions`・`footer` を渡すと、`Card` のよくある部分が決まった場所に置かれます。`level` を付けると題名が見出しになります。

```tsx file=src/Members.tsx live
import { Badge, Button, Card } from '@soroe/ui/react';

export default function Members() {
  return (
    <Card
      title="Members"
      level={2}
      actions={
        <>
          <Badge>3</Badge>
          <Button size="s">Invite…</Button>
        </>
      }
      footer="Changed 2 days ago"
    >
      Everyone here can edit this project.
    </Card>
  );
}
```

<!-- props: Card -->

## 形を保つ箱 {#a-box-that-keeps-its-shape}

`AspectRatio` は写真・動画・地図の形をどの幅でも保ちます。読み込んだときにページが動きません。中のものは箱いっぱいに広がり、はみ出た分は切れます。

```tsx file=src/Cover.tsx live
import { AspectRatio } from '@soroe/ui/react';

export default function Cover() {
  return (
    <div style={{ maxWidth: 320 }}>
      <AspectRatio ratio={16 / 9}>
        <svg viewBox="0 0 40 40" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Hills">
          <rect width="40" height="40" fill="#bcd7f5" />
          <path d="M0 30 Q10 16 20 28 T40 24 V40 H0Z" fill="#3f8f6b" />
        </svg>
      </AspectRatio>
    </div>
  );
}
```

<!-- props: AspectRatio -->

## 見出しと線 {#headings-and-lines}

`Heading` の大きさは `level` で決まります。`level` は、見た目の大きさではなくページの中での位置で選んでください。`level={1}` は 1 ページに 1 つで、
途中を飛ばしません。

`Separator` は 2 つの部分の間に引く線です。余白や見出しのほうがよいことも多いです。言葉を入れると
（`<Separator>or</Separator>`）、同じことをする 2 つの方法の間に置く線になります。

<!-- props: Heading -->

## 補足の文字 {#supporting-text}

`Muted` は隣の文字を補う文字です。`VisuallyHidden` は、読み上げソフトだけが読み、画面には出ません。目で見れば場所や絵から分かることを、
言葉にするときに使います。

<!-- props: VisuallyHidden -->

## アイコン {#icons}

アイコンは別のパッケージ `@soroe/icons` に入っています。一覧と部品での使い方は[アイコン](../icons.md)を見てください。

<!-- translated from: dc65634a4042 -->
