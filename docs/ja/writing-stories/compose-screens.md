# 画面を組み立てる（Compose screens）

_現在のソースにはありますが、まだ npm にはありません。_

compose アドオンはすでにあるストーリーを並べて 1 つの画面を組み立てます。一覧から足し、ドラッグで置き、props を変えます。画面はファイルに保存され、そのファイルがカタログのストーリーになります。

![3 枚のカードと一覧でできた画面。下に組み立てパネルがある](../../images/ja/compose-screens.webp)

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: ['@soroe/addon-compose'],
});
```

React、Preact、hono/jsx で描くカタログで使えます。

## 画面を作り始める {#start-a-screen}

`src/` に、中身が `{}` の `*.screen.json` ファイルを置きます。サイドバーに **Screen** というストーリーが増えます。題名はストーリーのファイルと同じく置き場所から決まり（`src/pages/weekly.screen.json` なら pages/weekly）、`title` を書けばその題名になります。このストーリーを開き、**組み立て**パネルを開きます。

- **部品**にはレイアウト（縦に並べる、横に並べる、グリッド、見出し、文章）と、サイドバーにあるすべてのストーリーが並びます。クリックすると画面に足されます。選んでいる部品が中に部品を入れられるものならその中に、そうでなければそのすぐ後ろに入ります。キャンバスへドラッグしても足せて、入る場所には線が出ます。
- キャンバスではクリックで部品を選び、ドラッグで別の場所へ動かせます。
- **画面にあるもの**には部品が入れ子のとおりに並びます。ドラッグすると、ほかの部品の間へ動かせます。中に部品を入れられるものの上で放すと、その中に入ります。ボタンで、選んでいる部品を前へ、後ろへ、外側の部品の外へ、1 つ前の部品の中へ動かせます。削除もできます。
- **プロパティ**には選んでいる部品の props のうち、コントロールがあるものの入力欄が並びます。「元に戻す」のボタンで、その prop をストーリーの値に戻せます。
- **コード**には画面が JSX で出ます。アプリのページにコピーして使えます。

どのボタンもキーボードで押せます。一覧の部品の上で上下の矢印キーを押すとその部品が動き、`Delete` を押すと消えます。

組み立てパネルを開いている間、キャンバスでのクリックは部品を押さずに選びます。ほかのパネルを開けば、画面はふつうのストーリーと同じように動きます。

レイアウトは縦、横、グリッドの 3 つです。座標で自由に置くことはできません。そうして置いた画面は少し狭いウィンドウで崩れるからです。画面がどう折り返すかは、ビューポートのツールで確かめられます。

## 部品になるもの {#what-a-part-is}

部品は 1 つのストーリーで、ストーリーのファイルに書いたとおりに描かれます。args、デコレーター、ローダー、`beforeEach`、`parameters.msw` でモックしたリクエストがそのまま使われます。画面が持つのは変えた props だけなので、ストーリーを直せば部品も変わります。ストーリーのうち使われないものは 2 つあります。play 関数と、プレビューファイルのデコレーターです。プレビューファイルのデコレーターは画面全体を 1 回だけ包みます。

独自の `render` 関数を持つストーリーは、決まった絵として扱われます。置くことはできますが、変えられる props はありません。

コンポーネントが文字でない `children` を受け取るなら、その部品は中にほかの部品を入れられます。型がない、children に別の名前を使っているなど、カタログが判断できないときは、ストーリーに書きます。

```tsx file=src/components/Card.stories.tsx project=card
import type { Meta, StoryObj } from '@soroe/soroe';

import { Card } from './Card';

const meta = {
  component: Card,
  args: { title: 'Orders' },
  parameters: { compose: { container: true } },
} satisfies Meta<typeof Card>;

export default meta;

export const Default: StoryObj<typeof meta> = {};
```

```tsx file=src/components/Card.tsx project=card
import type { ReactNode } from 'react';

export function Card({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <section>
      <h3>{title}</h3>
      {children}
    </section>
  );
}
```

`container: false` と書くと、逆に部品を入れられなくなります。中の部品は `children` として渡されます。

## ファイル {#the-file}

```json
{
  "title": "Pages/Weekly",
  "root": {
    "layout": "column",
    "props": { "padding": 24 },
    "children": [
      { "layout": "heading", "props": { "text": "This week" } },
      {
        "layout": "grid",
        "children": [
          { "story": "components-statcard--up" },
          { "story": "components-statcard--down", "props": { "label": "Orders" } }
        ]
      }
    ]
  }
}
```

| キー       | 意味                                                               |
| ---------- | ------------------------------------------------------------------ |
| `title`    | サイドバーでの画面の場所。書かなければファイルの置き場所で決まる   |
| `root`     | いちばん外側の部品。書かなければ空の縦並び                         |
| `story`    | ストーリーの id。アドレスの `/story/` の後ろの部分                 |
| `layout`   | `story` の代わりに書く。`column`、`row`、`grid`、`heading`、`text` |
| `props`    | ストーリーの args、またはレイアウトの既定値と違うもの              |
| `children` | 中の部品。レイアウトか、部品を入れられるストーリーに書く           |

| レイアウト | props（既定値）                                                                |
| ---------- | ------------------------------------------------------------------------------ |
| `column`   | `gap`（16）、`padding`（0）、`align`（`stretch`）                              |
| `row`      | `gap`（16）、`align`（`center`）、`justify`（`start`）。折り返す               |
| `grid`     | `columns`（3）、`gap`（16）、`minWidth`（200）。これより狭くなる所では列が減る |
| `heading`  | `text`、`level`（2）                                                           |
| `text`     | `text`                                                                         |

ファイルはパネルのほかに、手でも AI エージェントでも書けます。保存したものを読み込むと、同じ部品が同じ props で同じ順に並びます。なくなったストーリーの場所には、ストーリーがないことが表示されます。ファイルに間違いがあれば、カタログの起動時にファイル名と一緒に知らせます。

ファイルは `src/**/*.screen.json` から探します。探す場所は `screenGlob` で変えられます。

```ts file=soroe.config.ts project=glob
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: [{ name: '@soroe/addon-compose', options: { screenGlob: 'screens/**/*.screen.json' } }],
});
```

## 保存 {#save}

**保存**を押すと、画面がファイルに書き込まれます。それまで、パネルには**未保存の変更があります**と出ます。**新しい画面として保存**は `Pages/Weekly` のような名前を受け取り、開いているファイルの隣に `weekly.screen.json` を書きます。すでにあるファイルを置き換えることはありません。

ファイルを書き込むのは開発サーバーだけです。ビルドしたカタログでも画面は組み立てられ、**画面のファイルをコピー**で JSON を取り出して自分で保存できます。

## 元に戻す {#steps-back}

**元に戻す**と**やり直す**（`Ctrl+Z`。やり直しは `Shift` を足す）で、開いたときの画面まで変更を 1 つずつたどれます。カタログを開いている間は、ほかのストーリーを見ている間も、画面ごとに変更の履歴が残ります。`git pull` や手での編集でファイルが変わると、パネルはそのファイルの内容を表示します。それまでの画面には、1 つ元に戻すと戻れます。

## テスト {#tests}

画面はストーリーなので、`soroe test`、ビジュアルテスト、アクセシビリティのチェックがほかのストーリーと同じように調べます。画面には `screen` タグが付きます。ドキュメントページと、AI エージェントに伝えるコンポーネントの一覧には入りません。

<!-- translated from: 7d436df8dbdc -->
