# リッチテキストエディター

`RichTextEditor` は、仕上がりの見た目のまま文章を書く欄です。太字は太字で、リストはリストで表示されます。アプリが受け取るのは [Markdown エディター](./markdown-editor.md)と同じ Markdown なので、書いた文章は [`Markdown`](./markdown.md) で表示でき、保存する形式を増やさずに済みます。

> `@soroe/markdown` はまだ npm にありません。名前を登録したあとの最初の版から入ります。それまではリポジトリの
> `packages/markdown` にあります。

```tsx file=src/Note.tsx live=330
import { RichTextEditor } from '@soroe/markdown/react/rich';
import { useState } from 'react';

export default function Note() {
  const [text, setText] = useState('Tea for the meeting\n\n- Order **green tea**\n- Wash the cups');
  return <RichTextEditor aria-label="Note" value={text} onChange={setText} />;
}
```

このエディターはほかの部品とは別のパスから import します。`@soroe/markdown/react/rich`、`@soroe/markdown/preact/rich`、`@soroe/markdown/hono/rich` のどれかです。編集のエンジン（[ProseMirror](https://prosemirror.net/)）が一緒に入り、Markdown を読む部分とボタンを合わせて、圧縮後で約 110 KB あります。読み込むのは、このパスを import したページだけです。サーバーコンポーネントのある React のフレームワークでは、クライアントコンポーネントになります。

- **入るのも出るのも Markdown です。** `value` と `onChange` は Markdown の文章です。保存した同じ文章のまま、アプリはこのエディターと Markdown エディターを切り替えることも、両方を出すこともできます
- **日本語などの入力方式で書けます。** 変換の途中で押したキーは入力方式に任せます。[日本語などの入力方式](#input-methods)を見てください
- **文章の中のものは何も実行されません。** Markdown の中の HTML は文字として表示され、リンクにはリンクに使ってよいアドレスしか付きません。[残るもの](#what-is-kept)を見てください
- **マウスなしで使えます。** ボタンの列はツールバーで、Tab キーでは 1 回だけ止まります。欄が Tab キーを取ることはありません

`RichTextEditor` の props は次のとおりです。

<!-- props: RichTextEditorProps -->

## ボタンとキー {#buttons-and-keys}

| ボタン         | ショートカット     | 行の先頭に書くもの       |
| -------------- | ------------------ | ------------------------ |
| 太字           | `Ctrl` `B`         |                          |
| 斜体           | `Ctrl` `I`         |                          |
| 打ち消し線     | `Ctrl` `Shift` `X` |                          |
| 見出し         |                    | `#` から `######` と空白 |
| 引用           |                    | `>` と空白               |
| コード         | `Ctrl` `E`         | バッククォート 3 つ      |
| リンク         | `Ctrl` `K`         |                          |
| 箇条書き       |                    | `-` と空白               |
| 番号付きリスト |                    | `1.` と空白              |
| タスクリスト   |                    | `[ ]` と空白             |

Mac、iPhone、iPad ではショートカットを `Ctrl` の代わりに `⌘` で押します。

カーソルが欄の中にあるあいだは、これらのキーはブラウザーではなくエディターの操作になります。たとえば Firefox の `Ctrl` `K` を押しても、検索バーには移動しません。欄の外ではいつもどおりブラウザーの操作になります。

- **ボタンはカーソルのある場所を示します。** 太字の言葉の中では太字のボタンが押された状態（`aria-pressed`）になり、リストの中ではその種類のボタンが押された状態になります。もう一度押すと、その書式が消えます
- **コード**のボタンは、言葉を選んでいるときはその言葉をコードにします。何も選んでいないときは段落をコードブロックにし、コードブロックは段落に戻します。`Ctrl` `E` は言葉だけに使えます。選んだ所か、次に入力する文字をコードにします。コードブロックからは `Shift` `Enter` で出ます
- **リンク**のボタンを押すと、ボタンの下にアドレスを書く行が開きます。Enter か「適用」でリンクができ、Escape で行が閉じ、カーソルは文章に戻ります。`example.com` と書くと `https://example.com` になります。リンクの上で開くと、行にはそのアドレスと、リンクを外すボタンが出ます
- **リストの中**では、Enter で次の項目が始まり、空の項目で Enter を押すとリストが終わります。`Ctrl` `]` で項目が 1 段深くなり、`Ctrl` `[` で 1 段浅くなります。タスクには `Ctrl` `Enter` かチェックボックスでチェックを付けます
- **`Shift` `Enter`** は段落の中で改行します
- **`Ctrl` `Z`** は直前の変更を元に戻し、`Ctrl` `Shift` `Z` か `Ctrl` `Y` でやり直します。行がリストや見出しに変わった直後に Backspace を押すと、入力した記号に戻ります

Tab キーを押すと、ほかの欄と同じようにフォーカスが欄から出ます。欄が Tab キーを取ると、キーボードだけで操作する人が欄から出られなくなるからです。ボタンの列の中では矢印キー、Home、End でボタンからボタンへ動き、Tab キーでは最後に使ったボタンに戻ります。

スクリーンリーダーには複数行の文字の欄（`role="textbox"`、`aria-multiline`）として伝わります。名前は `aria-label` か `FormField` のラベルから付き、必須、エラー、読み取り専用の状態も伝わります。

## 日本語などの入力方式 {#input-methods}

入力方式は言葉を文章に入れる前に組み立てます。日本語では、かなを入力し、スペースキーで漢字に変換し、Enter で確定します。エディターは、言葉が確定するまで自分からは何もしません。

- 変換を確定する Enter では、段落もリストの項目も始まらない
- 変換の途中でショートカットを押しても、言葉は変わらない
- アプリが文章を持つ（`value`）ときも、変換の途中の言葉が壊れない。新しい `value` は言葉が確定するまで待つ

太字と斜体は、言葉を空白で区切らない日本語や中国語の文章の中でも効きます。Markdown は `これは**強調**です` になります。

ここまでは Chromium で確かめました。入力方式が送るのと同じ形で変換を送り、React、Preact、hono/jsx のそれぞれで見ています。各 OS の実際の入力方式、Safari と Firefox、スクリーンリーダー、スマートフォンでは、まだ確かめていません。

## 残るもの {#what-is-kept}

エディターが書いた Markdown は、読み直すと同じ文章になります。ブロック、言葉、リンク、コードが同じで、文字と数字の 1 つ 1 つに付いた強調も同じです。エディターで書いていない文章もエディターを通して傷むことはありません。`Markdown` で表示すると、同じ文字が同じ見た目で出て、リンクと画像も同じで、見出し、リストの項目、引用、表、チェックボックスの数も前と同じです。

- **ボタンのない Markdown は書かれたまま残ります。** 表、HTML、画像、リンクのアドレスを別の行に書いた定義（`[1]: https://…`）がこれに当たります。エディターはこれらを Markdown の文字のまま破線の枠の中に表示し、1 文字も変えずに書き戻します。枠の中は文字として直せます
- **書き方は変わることがあります。** `*` で書いたリストは `-` で書き、`===` の下線で書いた見出しは `#` で書き、アドレスを別の行に書いたリンク（`[言葉][1]`）はアドレスを中に入れて書き、リストの項目の間の空きはそろえます。読んだ結果は同じです
- **強調は言葉に付きます。** Markdown は `**「強調」**です` を太字として読みません。記号の片側が文字に接していなければならないからです。そのためエディターは、太字、斜体、打ち消し線の端にある空白、括弧、そのほかの句読点を記号の外に書きます（`「**強調**」です`）。太字の端にあるコードも同じです
- **リンクの中のコード**は、バッククォートか `]:` を含むときは、ふつうの言葉として書きます
- **空の段落**と、ブロックの最後の改行は書きません。Markdown にはこれらを表す書き方がないからです

エディターで作るリンクには、`http:`、`https:`、`mailto:`、`tel:` と、サイトの中のアドレスが使えます。`javascript:` のようなそれ以外のアドレスはアドレスを書く行で断ります。Markdown と一緒に入ってきたそうしたアドレスは Markdown には残りますが、ページの中ではアドレスが付きません。`Markdown` での表示と同じです。

## フォームの中 {#in-a-form}

[`FormField`](./forms.md) の中に置くと、エディターにラベル、ヒント、エラーの文が付きます。`name` を付けると、Markdown がフォームと一緒に送られます。

```tsx file=src/CommentForm.tsx live=330
import { RichTextEditor } from '@soroe/markdown/react/rich';
import { Button, FormField } from '@soroe/ui/react';

export default function CommentForm() {
  return (
    <form action="/comments" method="post">
      <FormField label="Comment" hint="Lists and links work here.">
        {(control) => <RichTextEditor {...control} name="comment" rows={4} />}
      </FormField>
      <Button type="submit">Send</Button>
    </form>
  );
}
```

`value` を省くと、エディターが文章を持ち、`defaultValue` から始まります。`readOnly` にすると、文章を読むことと選ぶことはできますが、変えられません。`disabled` にするとエディター全体が使えなくなります。

サーバーが書いたページは、スクリプトが動く前からボタンと文章を表示し、文章をフォームと一緒に送ります。編集は、ページのスクリプトが読み込まれてから始まります。

## 言葉 {#words}

ボタンの名前は [`UiProvider`](./install.md) のロケールかページの `lang` に合わせて、英語、日本語、中国語のどれかになります。`words` で別の言葉や、ほかの言語の言葉に差し替えられます。

```tsx file=src/Notiz.tsx
import { RichTextEditor } from '@soroe/markdown/react/rich';

export default function Notiz() {
  return (
    <RichTextEditor
      aria-label="Notiz"
      words={{ bold: 'Fett', italic: 'Kursiv', linkAddress: 'Adresse des Links' }}
    />
  );
}
```

## しないこと {#what-it-does-not-do}

- 表、画像、色、文字の大きさ、文字揃えのボタンはない。Markdown には色と大きさがない。Markdown にあってボタンのないものは[書かれたまま残る](#what-is-kept)
- 画像やファイルをアップロードしない
- 1 つの文章を複数の人が同時に書くことはできない
- HTML は渡さない。文章を表示するには、Markdown を [`Markdown`](./markdown.md) に渡す

<!-- translated from: 28b64d7cb91f -->
