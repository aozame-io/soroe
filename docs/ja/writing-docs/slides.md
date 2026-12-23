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

テーマは、スライドの色とフォントを決めます。アドオンには `light`・`dark`・`accent`（アクセントの色でスライドを塗る）の 3 つが入っています。
テーマを指定しないスライドは、カタログの色で出ます。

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

自分のテーマは、プレビューが読むスタイルシートに、テーマの名前で CSS 変数をまとめて書きます。スライドは
`--slide-background`・`--slide-color`・`--slide-muted`・`--slide-font`・`--slide-heading-font`・`--slide-heading-color` を読みます。

```css
[data-slide-theme='paper'] {
  --slide-background: #fbf7ef;
  --slide-color: #2b2118;
  --slide-muted: #6b5d4f;
  --slide-font: Georgia, serif;
}
```

スライドの上のストーリーの色は変わりません。テーマが変えるのは、ストーリーの周りのスライドです。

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

**未対応**: スライドの切り替えの効果と、次のスライドの画面を出す発表者ビュー（発表者の窓に出るのは、次のスライドの題です）。
紙の上では、スライドの中身は中央ではなく用紙の上から始まります。テーマを 1 枚だけに指定したスライドは、カタログの色で印刷されます。

<!-- translated from: 219673825457 -->
