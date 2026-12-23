# スライド（Slides）

_現在のソースにはありますが、まだ npm にはありません。_

slides アドオンは MDX のページを 1 枚ずつのスライドとして表示します。スライドに載るコンポーネントは本物のストーリーなので、
発表の途中で操作でき、コンポーネントを直せばスライドも変わります。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: ['@soroe/addon-mdx', '@soroe/addon-slides'],
});
```

## スライドを書く {#write-a-deck}

[MDX のページ](./mdx.md)に `*.slides.mdx` という名前を付けます。区切り線（`---`）を書くと、そこから次のスライドになります。
次の例はボタンのストーリーを載せたスライドです。

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Order now' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };
export const Disabled: Story = { args: { disabled: true } };
```

```mdx file=src/Talk.slides.mdx
import { Canvas, Meta } from '@soroe/soroe/blocks';

import * as ButtonStories from './components/Button.stories';

<Meta title="Talks/Our buttons" />

# Our buttons

What changed this quarter.

---

## One way to start an action

- A short label that starts with a verb
- One primary button on a screen

---

## Try it

<Canvas of={ButtonStories.Primary} />
```

MDX のページに書けるものはどれもスライドに載せられます。[Doc blocks](./doc-blocks.md)、自分のコンポーネント、コードブロック、
画像などです。1 枚目は表紙で、文字が大きくなります。

スライドは 1280 × 720 ピクセルの画面に合わせて配置し、表示する場所に合わせて拡大・縮小します。ノートパソコンでもプロジェクターでも、
文字とコンポーネントの大きさの比は変わりません。1 枚に入りきらない分は切れるので、スライドを分けてください。

横に並べるには `data-slide-columns` を付けた要素で囲みます。

```mdx nocheck
<div data-slide-columns>
  <Canvas of={ButtonStories.Primary} />
  <Canvas of={ButtonStories.Disabled} />
</div>
```

## 箇条書きを 1 項目ずつ出す {#show-a-list-one-item-at-a-time}

箇条書きを `data-slide-steps` を付けた要素で囲むと、項目が 1 つずつ出ます。

```mdx nocheck
<div data-slide-steps>

- A short label that starts with a verb
- One primary button on a screen

</div>
```

**次のスライド** を押すと次の項目が出て、最後の項目のあとは次のスライドに進みます。**前のスライド** を押すと、まず最後の項目が消えます。
戻ってきたスライドと、<kbd>Home</kbd> や <kbd>End</kbd> で移ったスライドでは、箇条書きがすべて出ています。
要素の中に箇条書きが無いときは、要素のすぐ下の子が 1 つずつ出ます。ページとして読むときと印刷では、すべて出ます。

## 発表者メモ {#speaker-notes}

`data-slide-notes` を付けた要素には、そのスライドで話すことを書きます。この要素はスライドにもページにも出ません。

```mdx nocheck
# Our buttons

<aside data-slide-notes>

Greet the room. Say who the talk is for.

</aside>
```

<kbd>N</kbd> か、バーのメモのボタンを押すと、発表者の窓が開きます。窓には、今のスライドのメモ、次のスライドの題、
窓を開いてからの時間が出ます。窓の中身はスライドに合わせて変わります。窓の中でも、矢印キーと 2 つのボタンでスライドを動かせます。
発表のときは、窓を手元の画面に置き、スライドをプロジェクターに映してください。

メモは、ブラウザーに送られるページの一部です。公開したカタログでは、発表者の窓を開いた人や、ページのソースを見た人がメモを読めます。

## テーマ {#themes}

テーマは、スライドの見た目を決めます。色のほかに、フォント、文字の大きさ、周りの余白、文字を置く位置も決めます。
テーマを指定しないスライドは、カタログの色で出ます。

`light`・`dark`・`accent`（アクセントの色でスライドを塗る）の 3 つは、カタログの色に合わせます。ほかに、それぞれの見た目を持つテーマが 13 個あります。

| テーマ      | 見た目                                                  |
| ----------- | ------------------------------------------------------- |
| `ink`       | 生成りの紙に明朝体。余白が広い                          |
| `chalk`     | 深緑の黒板に丸い文字。すべて中央                        |
| `blueprint` | 濃い青に等幅の大文字。細い枠が付く                      |
| `sunrise`   | 暖色のグラデーションに太い白文字。中央                  |
| `poster`    | 白地に黒。とても大きく詰まった見出しが上から始まる      |
| `terminal`  | 黒地に緑の等幅文字。小さめで密                          |
| `forest`    | 深緑にクリーム色の明朝の見出し。横に帯が付く            |
| `candy`     | 淡いピンクに丸い紫の文字。本文が大きめで中央            |
| `midnight`  | 深まる紺に、細く明るい見出し                            |
| `kraft`     | 黄土色の紙に茶色の明朝体。文字は下に置く                |
| `signal`    | 黄色に黒の大文字。枠が付く                              |
| `slate`     | 青みのある灰色に、小さめの落ち着いた文字。青い帯が 1 本 |
| `contrast`  | 黒地に白と黄色。本文が大きめ                            |

この 13 個では、どの文字の色も、背景とのコントラスト比が 4.5:1 以上です。フォントのファイルは入っていません。
どのテーマも、端末にあるフォント（日本語と中国語のフォントを含む）を名前で指定します。そのため、明朝体や丸い書体は端末によって少し違って見えることがあります。
13 個のどれも指定しないデッキは、この 13 個を読み込みません。

すべてのスライドのテーマは、プレビューのパラメーターで指定します。

```ts file=.soroe/preview.ts
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: { slides: { theme: 'dark' } },
};
export default preview;
```

1 枚だけテーマを変えるには、`data-slide-theme` を付けた要素をそのスライドに置きます。

```mdx nocheck
---

<span data-slide-theme="accent" />

## Thank you
```

自分のテーマは、プレビューが読むスタイルシートに、テーマの名前で CSS 変数をまとめて書きます。スライドが読む変数は、
`--slide-background`・`--slide-color`・`--slide-muted`・`--slide-accent`・`--slide-heading-color`・`--slide-font`・
`--slide-heading-font`・`--slide-heading-weight`・`--slide-heading-scale`・`--slide-heading-case`・
`--slide-heading-tracking`・`--slide-text-scale`・`--slide-leading`・`--slide-padding`・`--slide-justify`・
`--slide-items`・`--slide-align`・`--slide-frame`・`--slide-bar` です。

```css
[data-slide-theme='paper'] {
  --slide-background: #fbf7ef;
  --slide-color: #2b2118;
  --slide-muted: #6b5d4f;
  --slide-font: Georgia, serif;
}
```

スライドの上のストーリーの色は変わりません。テーマが変えるのは、ストーリーの周りのスライドです。

## ページの型 {#layouts}

型は、そのスライドの使い道を決め、見出し・段落・箇条書きをそれに合う位置に置きます。型は、スライドの中の要素に `data-slide-layout` で指定します。

```mdx nocheck
---

<span data-slide-layout="number" />

## Components shared by both apps

87%

Up from 61% a year ago
```

| 型          | 使い道                                                                        |
| ----------- | ----------------------------------------------------------------------------- |
| `cover`     | 最初の 1 枚。大きな題を下に置き、その下の段落は控えめに出す                   |
| `section`   | 章の始まり。章の名前だけを中央に置き、下に短い線を引く                        |
| `center`    | すべてを中央に置く                                                            |
| `statement` | スライドいっぱいの一文。段落がその一文になり、見出しは上の小さなラベルになる  |
| `number`    | 数字を 1 つ。見出しが何の数かを言い、最初の段落が数字になる                   |
| `quote`     | 引用（blockquote）を大きな文字で出し、その下の段落が誰の言葉かを言う          |
| `image`     | 画像がスライドを埋め、見出しや段落が下の端に重なる                            |
| `compare`   | `data-slide-columns` の要素の 2 つの子が 2 枚のカードになり、2 枚目に印が付く |
| `code`      | 小さな見出しと大きめのコードブロックを、上から置く                            |
| `figure`    | 小さな見出しを置き、残りを 1 つのストーリーやグラフに使う                     |
| `summary`   | 見出しを左に、要点を右に置く                                                  |
| `agenda`    | `summary` と同じ配置で、番号付きの箇条書き用。要点の前に大きな番号が付く      |

型とテーマは、同じ要素に書けます（`<span data-slide-layout="cover" data-slide-theme="ink" />`）。どの型も、どのテーマでも使えます。

## 発表する {#give-the-talk}

| キー                                                                | 動き                   |
| ------------------------------------------------------------------- | ---------------------- |
| <kbd>→</kbd> <kbd>↓</kbd> <kbd>Page Down</kbd> <kbd>Space</kbd>     | 次のスライド           |
| <kbd>←</kbd> <kbd>↑</kbd> <kbd>Page Up</kbd> <kbd>Shift+Space</kbd> | 前のスライド           |
| <kbd>Home</kbd> <kbd>End</kbd>                                      | 最初と最後のスライド   |
| <kbd>F</kbd>                                                        | 全画面表示と、その解除 |
| <kbd>N</kbd>                                                        | 発表者メモ             |

スライドの下のバーに、同じことができるボタンがあります。コンポーネントのボタンを押したり入力欄に文字を入れたりして、
フォーカスがコンポーネントの中にある間は、キーはコンポーネントに届きます。スライドの何もない所をクリックすると、
キーでスライドを動かせるようになります。

ストーリーはテーマや言語などツールバーの設定に従います。同じスライドをダークモードやほかの言語でも見せられます。

## ページとして読む {#read-it-as-a-page}

バーの**ページとして読む**を押すと、スライドが縦に並んだ普通のドキュメントページになります。**スライドで見る**で元に戻ります。
1 つのファイルを、発表のスライドとしても配る資料としても使えます。

## 共有する {#share-it}

スライドはカタログのページの 1 つです。[公開したカタログ](../sharing/publish.md)では、ほかのページと同じようにアドレスがあります。

- 特定のスライドへのリンクを作るには、ツールバーの**キャンバスを新しいタブで開く**でスライドだけを開き、アドレスをコピーします。
  アドレスの最後が `#3` のようなスライドの番号になっています。
- PDF にするにはそのタブをブラウザーで印刷します。スライド 1 枚が 1 ページになります。
- 文書として配るには、そのタブで**ページとして読む**を選んでから印刷します。普通の用紙に目次なしで印刷され、
  コンポーネントやコードブロックが途中で切れることもありません。

そのタブには、カタログの枠なしでページだけが表示されます。どのドキュメントページもこの方法で開けるので、
MDX で書いたページを 1 つの文書として見せたり送ったりできます。

**未対応**: 印刷での型と 1 枚だけのテーマ（印刷したデッキは、どの用紙もデッキのテーマで出て、型は付きません）、スライドの切り替えの効果、次のスライドの画面を出す発表者ビュー（発表者の窓に出るのは、次のスライドの題です）。
紙の上では、スライドの中身は中央ではなく用紙の上から始まります。テーマを 1 枚だけに指定したスライドは、カタログの色で印刷されます。

<!-- translated from: 7d639fe89891 -->
