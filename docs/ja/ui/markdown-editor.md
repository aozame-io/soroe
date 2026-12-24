# Markdown エディター

`MarkdownEditor` は Markdown を書く欄です。記号を書くボタンとプレビューが付いています。[`Markdown`](./markdown.md) と同じパッケージ `@soroe/markdown` に入っていて、プレビューは `Markdown` が描きます。

> `@soroe/markdown` はまだ npm にありません。名前を登録したあとの最初の版から入ります。それまではリポジトリの
> `packages/markdown` にあります。

```tsx file=src/Note.tsx live=330
import { MarkdownEditor } from '@soroe/markdown/react';
import { useState } from 'react';

export default function Note() {
  const [text, setText] = useState('Tea for the meeting\n\n- Order **green tea**\n- Wash the cups');
  return <MarkdownEditor aria-label="Note" value={text} onChange={setText} />;
}
```

Preact では `@soroe/markdown/preact` から、hono/jsx では `@soroe/markdown/hono` から import します。エディターは入力された文章を持ち、キーの操作を受け取るので、サーバーコンポーネントのある React のフレームワークではクライアントコンポーネントになります。

- **ふつうの文字の欄です。** 入力したものがそのまま Markdown になり、`<textarea>` に入ります。入力方式、元に戻す操作、スペルチェック、音声入力、スマートフォンのキーボードが、ほかの欄と同じに動きます。[日本語などの入力方式](#input-methods)を見てください
- **ボタンが記号を書きます。** 太字が `**` だと知らなくても書けます。ボタンをもう一度押すと、記号が消えます
- **マウスなしで使えます。** ボタンの列はツールバーで、Tab キーでは 1 回だけ止まります。欄が Tab キーを取ることはありません

`MarkdownEditor` の props は次のとおりです。

<!-- props: MarkdownEditorProps -->

## ボタンとキー {#buttons-and-keys}

| ボタン         | ショートカット | 書くもの                                                              |
| -------------- | -------------- | --------------------------------------------------------------------- |
| 太字           | `Ctrl` `B`     | 選んだ所の前後に `**`                                                 |
| 斜体           | `Ctrl` `I`     | 選んだ所の前後に `*`                                                  |
| 打ち消し線     |                | 選んだ所の前後に `~~`                                                 |
| 見出し         |                | 行の先頭に `##`                                                       |
| 引用           |                | 各行の先頭に `>`                                                      |
| コード         | `Ctrl` `E`     | 選んだ所の前後に `` ` ``。複数の行を選んだときは、前後の行にフェンス  |
| リンク         | `Ctrl` `K`     | `[選んだ所](url)`。`url` が選ばれるので、そのまま入力するか貼り付ける |
| 箇条書き       |                | 各行の先頭に `-`                                                      |
| 番号付きリスト |                | 各行の先頭に `1.`、`2.`、…                                            |
| タスクリスト   |                | 各行の先頭に `- [ ]`                                                  |

行の先頭の記号のあとには空白が 1 つ入ります。Mac、iPhone、iPad ではショートカットを `Ctrl` の代わりに `⌘` で押します。これらの機器では `Ctrl` と文字のキーがカーソルを動かすので、エディターは `Ctrl` に何もしません。

カーソルが欄の中にあるあいだは、これらのキーはブラウザーではなくエディターの操作になります。たとえば Firefox の `Ctrl` `K` を押しても、検索バーには移動しません。欄の外ではいつもどおりブラウザーの操作になります。

- **言葉の前後の記号**は言葉のすぐ前後に書きます。選んだ所の端の空白は記号の外に残ります。`** 太字 **` は太字にならないからです。何も選んでいないときは記号の組を書き、カーソルをその間に置きます。もう一度押すと記号が消え、同じ言葉が選ばれたままになります
- **行の先頭の記号**は、選んだ所がかかる行の全部に書きます。間にある空の行は飛ばします。どの行にもその記号がもうあるときは、ボタンが記号を消します。リストは種類が変わります。箇条書きを番号付きリストにすると `-` が番号に置き換わり、各行の字下げは残ります
- **リストの中の Enter** は同じ記号で次の項目を始めます。番号なら次の番号、タスクなら空のチェックボックスです。何も書いていない項目で Enter を押すと記号が消え、リストが終わります。引用も同じように続きます
- **リンク**は、アドレス（`https://…`）を選んでいたときは、それをアドレスの括弧に入れます。カーソルはリンクの言葉を書く場所に移ります

どの変更も入力と同じ方法で書くので、ブラウザーの「元に戻す」でボタン 1 回分ずつ戻せます。

Tab キーを押すと、ほかの欄と同じようにフォーカスが欄から出ます。欄が Tab キーを取ると、キーボードだけで操作する人が欄から出られなくなるからです。ボタンの列の中では矢印キー、Home、End でボタンからボタンへ動き、Tab キーでは最後に使ったボタンに戻ります。

## 日本語などの入力方式 {#input-methods}

入力方式は言葉を文章に入れる前に組み立てます。日本語では、かなを入力し、スペースキーで漢字に変換し、Enter で確定します。エディターは、言葉が確定するまで自分からは何もしません。

- 変換を確定する Enter では、リストの項目が始まらない
- 変換の途中でショートカットを押しても、言葉の中に記号が入らない
- アプリが文章を持つ（`value`）ときも、変換の途中の言葉が壊れない

太字と斜体は、言葉を空白で区切らない日本語や中国語の文章の中でも効きます（`これは**強調**です`）。そのため斜体は `_` ではなく `*` で書きます。Markdown は `_` を言葉の端でしか読まないからです。

Markdown の決まりのままになる所が 1 つあります。選んだ所の最初か最後の文字が括弧などの記号で、その外側に文字が続くとき、CommonMark は記号を太字として読みません（`これは**「強調」**です`）。プレビューで確かめられます。

## フォームの中 {#in-a-form}

[`FormField`](./forms.md) の中に置くと、エディターにラベル、ヒント、エラーの文が付きます。`name` を付けると、プレビューを開いている間も、文章がフォームと一緒に送られます。

```tsx file=src/CommentForm.tsx live=330
import { MarkdownEditor } from '@soroe/markdown/react';
import { Button, FormField } from '@soroe/ui/react';

export default function CommentForm() {
  return (
    <form action="/comments" method="post">
      <FormField label="Comment" hint="Markdown works here.">
        {(control) => <MarkdownEditor {...control} name="comment" rows={4} />}
      </FormField>
      <Button type="submit">Send</Button>
    </form>
  );
}
```

`value` を省くとエディターが文章を持ち、`defaultValue` から始まります。`readOnly` を付けると、文章はプレビューで見られますが変えられません。`disabled` を付けると、エディターの全体が使えなくなります。

## プレビュー {#the-preview}

最後のボタンを押すと、文章が読まれるときの見た目で出ます。もう一度押すと欄に戻ります。描くのは [`Markdown`](./markdown.md) なので、誰が書いた文章でも、あとで表示する場所と同じように安全です。`viewer` には、ページが文章を表示するときの props を渡します。プレビューとページが文章を同じように読むようにするためです。

```tsx file=src/CommentField.tsx
import { MarkdownEditor } from '@soroe/markdown/react';

export default function CommentField() {
  return (
    <MarkdownEditor
      aria-label="Comment"
      name="comment"
      viewer={{ headingLevel: 3, breaks: true, images: false }}
    />
  );
}
```

プレビューを開いている間は、記号を書くボタンが押せません。`preview={false}` にするとプレビューのボタンがなくなります。アプリが自分で欄の横に文章を表示するときに使います。

## 言葉 {#words}

ボタンの名前は [`UiProvider`](./install.md) のロケールかページの `lang` に合わせて、英語、日本語、中国語のどれかになります。`words` を渡すと、別の言葉やほかの言語の言葉に差し替えられます。

```tsx file=src/Notiz.tsx
import { MarkdownEditor } from '@soroe/markdown/react';

export default function Notiz() {
  return (
    <MarkdownEditor
      aria-label="Notiz"
      words={{ bold: 'Fett', italic: 'Kursiv', preview: 'Vorschau' }}
    />
  );
}
```

## しないこと {#what-it-does-not-do}

- 入力している間に、書式の付いた見た目では表示しない。欄には Markdown が出て、結果はプレビューに出る。[リッチテキストエディター](./rich-text-editor.md)は書式の付いた見た目で表示し、同じ Markdown を渡す
- 画像やファイルをアップロードしない。画像は `![説明](アドレス)` と書く
- 記号に色を付けない
- 表を書くボタンはない。手で書いた表は `Markdown` が読む

<!-- translated from: 721d2e870d81 -->
