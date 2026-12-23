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

## 発表する {#give-the-talk}

| キー                                                                | 動き                   |
| ------------------------------------------------------------------- | ---------------------- |
| <kbd>→</kbd> <kbd>↓</kbd> <kbd>Page Down</kbd> <kbd>Space</kbd>     | 次のスライド           |
| <kbd>←</kbd> <kbd>↑</kbd> <kbd>Page Up</kbd> <kbd>Shift+Space</kbd> | 前のスライド           |
| <kbd>Home</kbd> <kbd>End</kbd>                                      | 最初と最後のスライド   |
| <kbd>F</kbd>                                                        | 全画面表示と、その解除 |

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

**未対応**: 発表者用のメモと発表者ビュー、スライドの中の段階表示（箇条書きを 1 項目ずつ出すなど）、切り替えの効果、
スライド用のテーマ。印刷では、スライドの内容は用紙の中央ではなく上から始まります。

<!-- translated from: aa3abe581db6 -->
