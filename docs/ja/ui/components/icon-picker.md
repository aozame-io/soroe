# アイコンピッカー

`IconPicker` は、アプリの利用者が [Soroe のアイコン](../icons.md)から 1 つを選び、スタイルと色も決めるための部品です。利用者が作るフォルダ、ラベル、プロジェクトなどに使います。`IconPickerButton` は選んだアイコンを見せるボタンで、押すとすぐ横にピッカーを開きます。選んだアイコンは `PickedIcon` で描きます。

```tsx file=src/FolderIcon.tsx live=560
import { IconPicker, PickedIcon, type IconValue } from '@soroe/ui/react';
import { useState } from 'react';

export default function FolderIcon() {
  const [icon, setIcon] = useState<IconValue>({ name: 'FolderIcon', color: '#3178d8' });
  return (
    <>
      <p>
        <PickedIcon {...icon} size={24} /> Travel
      </p>
      <IconPicker value={icon} onChange={setIcon} />
    </>
  );
}
```

ピッカーが渡す値は 1 つで、アイコンの名前、スタイル、色が入っています。ただの文字なので、そのままデータベースに入れられます。

```json
{ "name": "FolderIcon", "iconStyle": "solid", "color": "#3178d8" }
```

`onChange` は、アイコンが押されたときと、選んだアイコンのスタイルか色が変わったときに呼ばれます。アイコンを選ぶ前に決めたスタイルと色はピッカーが覚えておき、次に選ぶアイコンに付けます。何も選ばれていない間は `value={null}` を渡します。

<!-- props: IconPicker -->

## 選んだアイコンを描く {#drawing}

`PickedIcon` は値を受け取ってアイコンを描きます。大きさは周りの文字と同じで、`size` で変えられます。絵は最初の 1 つが表示されるときに読み込み、それまでその場所は空いたままです。アイコンだけで意味を伝える所では `label` を渡します。渡さなければ、読み上げソフトはアイコンを読み飛ばします。

保存した値は、アイコンの名前があとから変わったときなどに、合わなくなることがあります。アイコンにない名前では何も描かず、スタイルにない値ではテーマのスタイルのままにします。

アプリを書く時点で決まっているアイコンに `PickedIcon` は要りません。`@soroe/icons` からそのアイコンを import すれば、アプリに入る絵は全部ではなく 1 つで済みます。

<!-- props: PickedIcon -->

## 色 {#colors}

最初の色は周りの文字の色（`currentColor`）で、テーマに合わせて変わります。続く 7 色は明るい色と暗い色の中間にあります。どの色もライトテーマとダークテーマの両方の面に対してコントラストが 3:1 以上あるので、アイコンの色はどちらのテーマでも同じです。最後のボタンはほかの色を作るパネルを開きます。そこで作った色のコントラストは確かめません。

ブランドの色は `colors` で渡します。`onlyColors` を付けると、ほかの色を作るボタンがなくなります。

```tsx file=src/LabelIcon.tsx live=420
import { IconPicker } from '@soroe/ui/react';

const BRAND = [
  { value: '#0e8a8a', title: 'Lagoon' },
  { value: '#c9660a', title: 'Amber' },
];
const ICONS = ['StarIcon', 'HeartIcon', 'FlagIcon', 'BookmarkIcon', 'TagIcon'];

export default function LabelIcon() {
  return (
    <IconPicker
      icons={ICONS}
      iconStyles={['solid', 'line']}
      colors={BRAND}
      onlyColors
      style={{ height: 'auto' }}
    />
  );
}
```

`icons` を渡すと、名前を挙げたアイコンだけが残ります。アイコンに色を付けさせないときは、`colors={[]}` と `onlyColors` を渡します。

## スタイル {#styles}

スタイルは `line`、`solid`、`duotone`、`sharp`、`thin`、`bold` の 6 つです。ピッカーの中のアイコンはすべて、いま選ばれているスタイルと色で表示されます。値にはいつもスタイルが入るので、別の `iconStyle` を持つ[テーマ](../theming.md)の中でもアイコンの見た目は変わりません。テーマに任せるときは、`PickedIcon` に渡す値から `iconStyle` を外します。`iconStyles` を渡すと選べるスタイルを絞れます。1 つだけにすると、選ぶ欄は出ません。

## 検索 {#search}

名前と検索語は英語、日本語、中国語の 3 つです。ピッカーの `locale`、[`UiProvider`](../languages.md)、ページの言語の順で決まります。ほかの言語では英語になります。日本語と中国語では、英語の語でもアイコンが見つかります。`StarIcon` のような部品の名前でも見つかります。

## ピッカーを開くボタン {#button}

`IconPickerButton` は選んだアイコンを見せ、押すとポップアップでピッカーを開いて検索欄にフォーカスを置きます。アイコンを押すと閉じます。スタイルと色は、閉じずに変えられます。`label` はボタンの名前なので、何のためのアイコンかを書きます。

```tsx file=src/ProjectName.tsx live=120
import { IconPickerButton, Stack, type IconValue } from '@soroe/ui/react';
import { useState } from 'react';

export default function ProjectName() {
  const [icon, setIcon] = useState<IconValue | null>(null);
  return (
    <Stack row gap="s">
      <IconPickerButton label="Icon of the project" value={icon} onChange={setIcon} />
      <span>Summer campaign</span>
    </Stack>
  );
}
```

<!-- props: IconPickerButton -->

## キーボード {#keyboard}

- 検索欄では下矢印キーでアイコンへ移り、Enter で最初に見つかったアイコンを選ぶ
- アイコンの中では矢印キーで格子の上を動き、Home と End で行の端へ移る。最初の行で上矢印キーを押すと検索欄へ戻る
- Tab キーが止まるアイコンは 1 つだけ。初めは選んだアイコン、そのあとは最後にいたアイコンに止まる
- スタイルと色はラジオボタンで、矢印キーで選ぶ

## 読み込むもの {#what-is-loaded}

圧縮した大きさは、絵が約 10 KB、名前が 4〜9 KB です。部品には含まれません。最初のピッカーか `PickedIcon` が表示されるときに読み込むので、どちらも描かないアプリが読み込むことはありません。届かなければピッカーがその旨を表示し、やり直すボタンを出します。

サーバーは `PickedIcon` の場所を空けて書き出し、ブラウザーがそこに絵を入れます。メールや hono/jsx だけのページのようにブラウザーでスクリプトが動かない所では、`@soroe/icons` から名前でアイコンを取り出します。

```tsx file=src/ServerIcon.tsx
import * as icons from '@soroe/icons/react';

const all = new Map(Object.entries(icons));

export function ServerIcon({ name, color }: { name: string; color: string }) {
  const Drawn = all.get(name);
  return Drawn === undefined ? null : <Drawn color={color} />;
}
```

**未対応**: アプリが自分で用意したアイコン、最近使ったアイコンの一覧。

<!-- translated from: b304d8378b90 -->
