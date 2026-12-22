# アイコン

_0.0.3 より後に追加（[新着情報](../whats-new.md)）。_

`@soroe/icons` には、アプリでよく使うアイコンが、1 つずつ部品として入っています。アプリに入るのは読み込んだものだけで、1 つ
約 0.1 KB です。依存パッケージも、スタイルも、設定もありません。Soroe UI を使わないアプリでも使えます。

```sh
bun add @soroe/icons@alpha
```

```tsx file=src/Signature.tsx live
import { CheckIcon, HeartIcon, StarIcon } from '@soroe/icons/react';

export default function Signature() {
  return (
    <>
      <p>
        <CheckIcon /> Saved
      </p>
      <p style={{ fontSize: 24, color: 'crimson' }}>
        <HeartIcon /> With love
      </p>
      <p>
        <StarIcon label="Favorite" size={32} strokeWidth={1} />
      </p>
    </>
  );
}
```

Preact では `@soroe/icons/preact`、hono/jsx では `@soroe/icons/hono` から読み込みます。React のサーバーコンポーネントでも描けて、
そのときブラウザーにはアイコンの JavaScript が届きません。

- アイコンは周りの文字と同じ大きさ、同じ色になります。`size`（ピクセルか CSS の長さ）は、それでは合わないところにだけ付けてください
- 読み上げソフトはアイコンを飛ばします。同じことを隣の文字が伝えているからです。文字が無いところでは、アイコンに `label` を付けるか、
  `label` を持つ [`IconButton`](./components/buttons.md) を使ってください
- `strokeWidth` は線の太さで、書かなければ 1.3 です。`className`、`style`、`id` など、ほかに渡したものは `<svg>` に付きます

## Soroe UI の部品で使う {#in-soroe-ui}

`icon` という名前の props に、要素を渡します。大きさは部品が決めるので、`size` は書かないでください。

```tsx file=src/InUi.tsx live
import { SaveIcon, SearchIcon, SettingsIcon } from '@soroe/icons/react';
import { Button, IconButton, NavList, Stack } from '@soroe/ui/react';

export default function InUi() {
  return (
    <Stack>
      <Stack row>
        <Button>
          <SaveIcon /> Save
        </Button>
        <IconButton icon={<SettingsIcon />} label="Settings" />
      </Stack>
      <NavList label="Pages" items={[{ title: 'Search', href: '#search', icon: <SearchIcon /> }]} />
    </Stack>
  );
}
```

ほかのアイコン集のものも `icon={<Star />}` のように渡せて、同じ大きさになります。

## すべてのアイコン {#all-icons}

アイコンを押すと、読み込むための 1 行をコピーします。

<div class="soroe-github-only">

一覧は[ウェブサイト](https://aozame-io.github.io/soroe/ja/ui/icons)で表示されます。GitHub 上のこのファイルには出ません。

</div>

<IconList />

どのアイコンも型は `Icon` です。自分の一覧や props に使えます。

```tsx file=src/Links.tsx live
import { HomeIcon, MailIcon, SettingsIcon, type Icon } from '@soroe/icons/react';

const LINKS: { text: string; icon: Icon }[] = [
  { text: 'Home', icon: HomeIcon },
  { text: 'Messages', icon: MailIcon },
  { text: 'Settings', icon: SettingsIcon },
];

export default function Links() {
  return LINKS.map(({ text, icon: Picture }) => (
    <p key={text}>
      <Picture /> {text}
    </p>
  ));
}
```

<!-- translated from: 39c5d6e7f9ed -->
