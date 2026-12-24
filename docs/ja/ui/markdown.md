# Markdown

`@soroe/markdown` は Markdown で書いた文章を Soroe UI の見た目で表示します。Soroe UI とは別のパッケージなので、Markdown を使わないアプリには何も入りません。

> `@soroe/markdown` はまだ npm にありません。名前を登録したあとの最初の版から入ります。それまではリポジトリの
> `packages/markdown` にあります。[Markdown エディター](./markdown-editor.md)と[リッチテキストエディター](./rich-text-editor.md)は同じパッケージに入っています。

```sh
bun add @soroe/markdown @soroe/ui
```

```tsx file=src/Recipe.tsx live=340
import { Markdown } from '@soroe/markdown/react';

const recipe = `# Brewing tea

Good tea needs **fresh water** and a little patience.

1. Warm the pot with hot water, then pour it out
2. Add the leaves and the water
3. Wait, then pour through a strainer

> Water that is still boiling makes green tea bitter.

More in the [guide to tea](https://example.com/tea).`;

export default function Recipe() {
  return <Markdown text={recipe} />;
}
```

Preact では `@soroe/markdown/preact` から、hono/jsx では `@soroe/markdown/hono` から読み込みます。色と大きさは Soroe UI のトークンなので、
ページにはアプリの [`UiProvider`](./install.md) が要ります。

- **誰が書いた文章でも安全。** 文章は要素になります。ブラウザーが HTML として読むことはありません。詳しくは
  [誰が書いたか分からない文章](#a-text-from-anybody)にあります
- **HTML だけで出来上がる。** サーバーが文章を丸ごと書くので、ブラウザーでスクリプトを待つものがありません。サーバーコンポーネントのある
  React のフレームワークでは、`Markdown` はサーバーコンポーネントです
- **見えなくても読める。** 見出しは順番を保ちます。幅の広い表と長いコードの行はキーボードでスクロールでき、タスクのチェックボックスにはその項目の言葉が名前として付きます

`Markdown` の props は次のとおりです。

<!-- props: MarkdownProps -->

## 読める書き方 {#what-it-reads}

[CommonMark](https://commonmark.org/) と、GitHub がそれに足したものを読みます。足したものは表、タスクリスト、打ち消し線、記号を付けなくてもリンクになるアドレスです。

```tsx file=src/Week.tsx live=330
import { Markdown } from '@soroe/markdown/react';

const week = `| Tea | Water | Minutes |
| :-- | :-: | --: |
| Green | 80 °C | 2 |
| Black | 95 °C | 4 |

- [x] Order green tea
- [ ] Try the ~~oolong~~ herbal blend

Questions to tea@example.com, or see https://example.com/tea.`;

export default function Week() {
  return <Markdown text={week} />;
}
```

- 表は列ごとの揃え方を指定できます。置かれた場所より広い表はその場でスクロールし、キーボードでも動かせます。スクリーンリーダーには、列の見出しが表の名前として伝わります
- タスクのチェックボックスは済んだかどうかを示します。押せません。文章は表示するだけで、編集はしないからです
- コードは打ったとおりの文字で出ます。フェンスのあとの言語は `<code>` のクラス `language-…` になります。ハイライターが探すのはこのクラスです。`Markdown` 自身は色を付けません。`code` を使うと、色を付けるビューアーにブロックを渡せます。[チャットと Markdown の中で](./code.md#markdown)を見てください
- 段落の中の改行は HTML と同じく空白になります。日本語や中国語の文字に挟まれた改行は何にもなりません。空白を入れずに書く言葉だからです
- 名前の付いた文字参照は HTML 4 のもの（`&copy;`、`&nbsp;`、`&rarr;` のほか 250 個）を読みます。数字の文字参照（`&#169;`）は全部読みます。ほかの名前は書いたとおりに出ます

脚注、数式、GitHub のアラート（`> [!NOTE]`）は読みません。脚注は書いた文字のまま出ます。

## ページの中の見出し {#headings}

ページの `<h1>` は 1 つです。データベースの欄から来た文章が 2 つ目を持ち込んではいけません。`headingLevel` は `#` が何番目の見出しになるかを決めます。
`headingLevel={3}` なら `#` は `<h3>`、`##` は `<h4>` です。大きさは文章の中での大きさのままなので、`#` がいちばん大きいのは変わりません。
`<h6>` より下の見出しにはなりません。

## 誰が書いたか分からない文章 {#a-text-from-anybody}

`Markdown` は、訪れた人が書いた文章のために作ってあります。コメント、説明文、言語モデルの答えなどです。どんな文章を渡しても、その中のものは何も実行されません。

```tsx file=src/Comment.tsx live=300
import { Markdown } from '@soroe/markdown/react';

const comment = `# Thanks!
This worked for me.

<img src="x" onerror="alert('hello')">

[Click here](javascript:alert('hello')) to see what I mean.
![A photo of my cup](https://example.com/cup.jpg)`;

export default function Comment() {
  return <Markdown text={comment} headingLevel={3} breaks images={false} newTab />;
}
```

- **HTML は実行しない。** 文章の中の HTML は書いたとおりにコードの文字で出ます。コメント（`<!-- … -->`）は出しません。`<br>` は改行になります。
  表の中で改行する方法はこれだけです。文章を HTML としてブラウザーに渡すことが無いので、サニタイズするものもすり抜けるものもありません
- **リンクは誰が書いた文章でも行ってよい所にだけ行く。** 行き先は `https:` と `http:`、メールアドレス（`mailto:`）、電話番号（`tel:`）、自分のサイトのパスです。
  `javascript:` や `data:` のような、ほかの行き先のリンクは言葉だけになります。アドレスに大文字、タブ、文字参照を混ぜても通りません
- **画像は `https:`、`http:`、自分のサイトからだけ読み込む。** よそから読み込む画像は、誰がいつ文章を開いたかをそのサーバーに伝えます。
  `images={false}` にすると画像を読み込みません。画像はその説明を言葉にしたリンクになります
- **読めない文章は書いたとおりに出す。** 何千段も入れ子になった文章でも、ページは止まりません

`breaks` を付けると、改行が全部そのまま改行になります。GitHub のコメントやチャットと同じです。`newTab` を付けると、リンクは `rel="noopener noreferrer"`
付きで新しいタブに開きます。

アプリの側に残る判断は知らない人のリンクをどこまで通すかです。`Markdown` はウェブのアドレスを全部通します。あなたのサイトに見せかけたアドレスも通ります。

## サーバーで動く hono/jsx {#honojsx-on-a-server}

hono/jsx がサーバーで描き、CSS のバンドラーが無いページでは、`<MarkdownStyles />` をページに 1 回、`UiProvider` の中に置きます。
ほかの場合は `Markdown` を読み込めばスタイルも付いてきて、`MarkdownStyles` は何も描きません。ビルドがまったく無いページでは、
`@soroe/ui/styles.css` のあとに `@soroe/markdown/styles.css` をリンクします。

<!-- props: MarkdownStylesProps -->

## 中に入っているもの {#what-is-inside}

Markdown を読むのは [marked](https://github.com/markedjs/marked) です。使うのは読む部分だけで、HTML を書く部分は使いません。
パッケージの中に入っているので、ほかに入れるものはありません。Markdown を表示するアプリのスクリプトは、圧縮した大きさで約 22 KB 増えます。

<!-- translated from: 867f887520a3 -->
