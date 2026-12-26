# 画面遷移図（Screen flows）

_現在のソースにはありますが、まだ npm にはありません。_

flow アドオンは、機能の画面がどうつながっているかを図にします。箱の中身は本物のストーリーなので、画面を直せば図も変わります。

![ショップから注文までの画面遷移図。メールアドレスを間違えたときの分岐もある](../../images/ja/screen-flow.webp)

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: ['@soroe/addon-flow'],
});
```

## 図を書く {#write-a-flow}

`src/` に `*.flow.json` ファイルを置くと、サイドバーにページが増えます。題名は `<epic>/UX Flow` です。`title` を書けば、その題名になります。

```json
{
  "epic": "Order",
  "scenarios": [{ "id": "buy", "label": "Buy coffee" }],
  "nodes": [
    {
      "id": "shop",
      "data": {
        "label": "Shop",
        "stories": [{ "id": "pages-shop--default" }],
        "scenarios": ["buy"]
      }
    },
    {
      "id": "valid",
      "data": { "label": "Valid email?", "kind": "decision", "scenarios": ["buy"] }
    },
    { "id": "cancel", "data": { "label": "Cancel", "noStoryReason": "Planned for May" } }
  ],
  "edges": [
    { "id": "pay", "source": "shop", "target": "valid", "label": "Pay" },
    { "id": "stop", "source": "valid", "target": "cancel", "label": "No" }
  ]
}
```

画面（`nodes`）と画面の間の移動（`edges`）は、左から右へ自動で並びます。

| ノードの `data` のキー | 意味                                                                                      |
| ---------------------- | ----------------------------------------------------------------------------------------- |
| `label`                | 箱の上に出す画面の名前                                                                    |
| `stories`              | その画面を見せるストーリーの id。2 つ以上あれば、箱の上のメニューで切り替えられる         |
| `kind`                 | `'decision'` にすると、ストーリーのないひし形になる。画面を出さずに処理が分かれる所に使う |
| `noStoryReason`        | ストーリーがまだないとき、箱の中に出す文                                                  |
| `scenarios`            | この画面を通る `scenarios` の id                                                          |

ストーリーの id は、アドレスの `/story/` の後ろの部分です。id が間違っていれば、そのことが箱の中に出ます。存在しないノードへの移動は、カタログのビルド時に知らせます。

## 図を見る {#read-a-flow}

- 画面をクリックすると、そのストーリーが開きます。
- シナリオのボタンを押すと、そのシナリオが通らない所が薄くなります。シナリオの画面どうしをつなぐ移動は、シナリオが通るものとして
  扱います。移動の `data` に `scenarios` があれば、その指定に従います。
- 図の下の**遷移の一覧**には、すべての矢印が文で並びます。

ストーリーは、テーマや言語などツールバーの設定に従います。play 関数も 1 つずつ順に動くので、何度か操作した後の画面も見せられます。

## 画面の大きさ {#screen-size}

ストーリーは、スマートフォンに合わせた 390 × 720 の画面に描かれます。大きさは `x-screen` で変えます。ファイル全体にも、1 つのノードの `data` にも書けます。

```json
{ "epic": "Order", "x-screen": { "width": 1280, "height": 800 }, "nodes": [], "edges": [] }
```

## インタラクションから作る図 {#diagrams-from-interactions}

ストーリーに [play 関数](../writing-stories/play-function.md)がある部品では、自動で作られるドキュメントページの最後に**操作の流れ**が付きます。書くものは何もありません。アドオンがストーリーの
play 関数をインタラクションごとに止めながら動かし、ページの見た目が変わるたびに 1 つの画面として描きます。

![注文の手続き。メールアドレスを間違えるとエラーに、正しければ住所の入力、お礼の画面へと進む](../../images/ja/interaction-flow.webp)

- 矢印には入力した文字や押したボタンが、ページにある言葉で書かれます。パスワードは表示しません。
- 同じ画面を通るストーリーは箱を共有するので、途中で分かれる 2 つのストーリーは、枝分かれする 1 つの図になります。
- ストーリーの最後の画面には、そのストーリーの名前が付きます。
- 確認だけのインタラクションのように、見た目が変わらないものは画面になりません。新しい画面が 1 つもなければ、図も出ません。
- play 関数が失敗すると、図はそこまでで終わります。どのストーリーがどんなエラーで失敗したかは、図の上に出ます。

図の所までスクロールすると、ストーリーが 1 つずつ順に動きます。play 関数は 1 つのストーリーの中だけで動くので、アプリのページからページへの矢印は
`*.flow.json` ファイルに書きます。

画面の大きさは `parameters.flow` で変えます。図を出さない設定もここに書きます。部品ごとに書くほか、`preview.ts` に書けば全体に効きます。

```ts nocheck
parameters: { flow: { screen: { width: 1280, height: 800 } } } // or { flow: { disable: true } }
```

指定がなければ、画面の幅は 390 です。高さはストーリーに合わせて決まり、720 までです。

## ほかのフォルダ {#other-folders}

ファイルの場所は、プロジェクトのルートからのパスで `flowGlob` に書きます。既定は `src/**/*.flow.json` です。

```ts nocheck
addons: [{ name: '@soroe/addon-flow', options: { flowGlob: 'flows/*.flow.json' } }];
```

**Storybook との違い**: Storybook 自体に、このようなページはありません。ファイルの形式はアドオン
[Story Flow](https://github.com/zigbang/storybook-addon-story-flow) と同じなので、同じファイルを両方で使えます。Story Flow
の機能のうち、カバレッジの色、タグ、状態の表示、きっかけになる要素の強調、配置の編集はありません。

<!-- translated from: cecb16643acb -->
