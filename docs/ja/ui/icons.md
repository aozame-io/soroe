# アイコン

`@soroe/icons` には、アプリでよく使うアイコンが、1 つずつ部品として入っています。アプリに入るのは読み込んだものだけで、1 つ
約 0.1 KB です。依存パッケージも、スタイルも、設定もありません。Soroe UI を使わないアプリでも使えます。

```sh
bun add @soroe/icons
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

## 大きさ、色、線の太さ {#size-color-and-line}

何も書かなければ、アイコンは周りの文字に合わせて変わります。まとめて変えるときは、テーマなど、囲む要素の CSS で変えます。1 つだけ
変えるときは props を使います。

| props         | 書かないとき                | 要素の中のアイコンをまとめて変える |
| ------------- | --------------------------- | ---------------------------------- |
| `size`        | 文字と同じ大きさ（`1em`）   | `font-size`                        |
| `color`       | 文字の色                    | `color`                            |
| `strokeWidth` | 1.3（16×16 のマスでの太さ） | `--soroe-icon-stroke`              |

```tsx file=src/Ratings.tsx live
import { HeartIcon, StarIcon } from '@soroe/icons/react';

export default function Ratings() {
  return (
    <p style={{ fontSize: 24, color: 'teal' }}>
      <StarIcon /> <StarIcon fill="currentColor" /> <StarIcon size={40} strokeWidth={0.8} />{' '}
      <HeartIcon label="Favorite" color="crimson" />
    </p>
  );
}
```

アプリ全体の線を太くするなら、次のように書きます。

```css
:root {
  --soroe-icon-stroke: 1.5;
}
```

ダークモードなどのテーマのために、ほかにすることはありません。アイコンの色は文字と一緒に変わり、描き直しも起きません。`className`、`style`、`id` など、
ほかに渡したものは `<svg>` に付きます。

選んだ星のように、閉じた形を塗るときは `fill="currentColor"` か `tone={1}` を渡します。右から左に読む言語でも、矢印は自動では反転しません。CSS の
`:dir(rtl)` で `scale: -1 1` を付けてください。

## スタイル {#styles}

どのアイコンにも、線、ソリッド、2 トーン、シャープがあります。2 トーンとシャープと線の太さは同じアイコンに CSS を当てるだけなので、テーマでアプリ全体を
変えられ、絵は増えません。ソリッドは塗るために描き直した絵なので、import を変えて選びます。

| スタイル   | 1 つだけ変える                                                   | 要素の中のアイコンをまとめて変える                       |
| ---------- | ---------------------------------------------------------------- | -------------------------------------------------------- |
| 線         | そのまま                                                         |                                                          |
| 2 トーン   | `tone={0.2}`                                                     | `--soroe-icon-tone: 0.2`                                 |
| シャープ   |                                                                  | `--soroe-icon-cap: square` と `--soroe-icon-join: miter` |
| 細い・太い | `strokeWidth`                                                    | `--soroe-icon-stroke`                                    |
| ソリッド   | `StarSolidIcon`。または `@soroe/icons/react/solid` の `StarIcon` | import                                                   |

```tsx file=src/Styles.tsx live
import { BellIcon, BellSolidIcon, StarIcon, StarSolidIcon } from '@soroe/icons/react';

export default function Styles() {
  return (
    <p style={{ fontSize: 24 }}>
      <BellIcon /> <BellIcon tone={0.2} /> <BellSolidIcon /> <StarIcon /> <StarIcon tone={0.2} />{' '}
      <StarSolidIcon />
    </p>
  );
}
```

スタイルは組み合わせられます。次のように書くと、ページの一部のアイコンが 2 トーンでシャープになります。

```css
.brand {
  --soroe-icon-tone: 0.2;
  --soroe-icon-cap: square;
  --soroe-icon-join: miter;
}
```

- **2 トーン**はアイコンの閉じた形を薄く塗ります。濃さは 0（塗らない）から 1（塗りつぶす）です。矢印のように線だけのアイコンは変わりません
- **ソリッド**のアイコンは、同じ名前に `Solid` が入ります。全部をソリッドにするアプリは、`@soroe/icons/react/solid` から元の名前のまま読み込めば、
  ほかは何も変えずに済みます。アイコンの中の模様は抜きになり、線だけのアイコンは線が太くなります。太さは 1.6 で、`--soroe-icon-solid-stroke` で変えられます
- **アプリに入るのは import したものだけ**なのは、どのスタイルでも同じです。ソリッドのアイコンに線のアイコンは付いてきません。ほかのスタイルは同じ絵を使います

## アクセシビリティ {#accessibility}

- **文字の隣**のアイコンには、何も要りません。文字がもう伝えているので、読み上げソフトは飛ばします
- **アイコンだけのボタン**では、名前はアイコンではなくボタンに付けます。`<IconButton icon={<TrashIcon />} label="Delete" />` と書くか、
  自分の `<button>` なら `aria-label` を付けます
- **それだけで何かを伝えるアイコン**（お気に入りの星など）には `label` を付けます。見た目ではなく意味を書きます。「星」ではなく
  「お気に入り」です
- **色**: 見分ける必要のあるアイコンは、背景とのコントラストを 3:1 以上にします（WCAG 1.4.11）。色だけで伝えることは
  しないでください
- **細い線**は見えにくくなります。16px のアイコンで `strokeWidth` を 1 より小さくすると、線が 1 ピクセルより細くなります。大きな
  アイコンにだけ使ってください
- **ハイコントラスト**: システムが色を置き換えるときは、`color` に何を書いても文字の色になります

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

ほかのアイコン集のアイコンも `icon={<Star />}` のように渡せて、同じ大きさになります。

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

<!-- translated from: a65f063e3ccc -->
