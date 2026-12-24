# フォント {#fonts}

`FontViewer` はフォントのファイルの中身を見るための部品です。自由に書き換えられる見本を何種類かのサイズで表示し、フォントに入っている文字の一覧と、ライセンスなどフォント自身が持つ情報も表示します。

```tsx file=src/OurFont.tsx
import { FontViewer } from '@soroe/ui/react';

export default function OurFont() {
  return <FontViewer src="/fonts/our-font.woff" />;
}
```

- `src` にはアドレスかファイルのバイト列を渡します。バイト列は `Blob`（[`FileField`](./text-fields.md#files) で選んだ `File` など）、`ArrayBuffer`、`Uint8Array` のどれかです
- 開けるのは TrueType（`.ttf`）、OpenType（`.otf`）、WOFF、WOFF2 です。複数のフォントを 1 つにまとめたファイル（`.ttc`）は開けません
- 別のオリジンにあるファイルにはページからの読み取りを許可する CORS ヘッダーが必要です
- フォントを使うのはビューアーの中だけです。ページのほかの部分のフォントは変わらず、ビューアーが消えるとフォントもページから外れます
- `className` で高さを決めると、入りきらない部分はビューアーの中でスクロールします

## 見本 {#the-sample}

最初に出るのはアプリの言語の文です。ただし、その文字が全部フォントに入っているときに限ります。記号だけのフォントではフォントに入っている最初の数十文字が出ます。`sample` を渡すと最初の文を変えられます。表示した文は読者が書き換えられます。

フォントに無い文字はブラウザーが別のフォントで描きます。それをこのフォントの文字だと思わないように、ビューアーは無い文字を文の下に並べます。

バリアブルフォントには太さなどの軸ごとにスライダーが付きます。名前の付いたスタイルはリストから選べます。

## 文字の一覧 {#the-characters}

文字は種類（ラテン文字、ひらがななど）で絞り込めます。1 ページに出るのは 240 文字です。文字を押すと大きく表示され、Unicode・HTML・CSS での書き方と、コピーするボタンが出ます。検索欄には `é` のような文字そのものか、`U+00E9` のようなコードを入れます。

Tab キーで止まるのは一覧の中の 1 か所だけです。矢印キーで隣の文字へ、Home と End で行の端へ移動します。

## Chrome での WOFF2 {#woff2-in-chrome}

WOFF2 はどのブラウザーでも描けるので、見本はいつでも表示できます。文字の一覧、軸、詳細を出すには、ビューアーが自分でファイルを展開する必要があります。Brotli の展開をページに提供しているブラウザーでは、その機能を使います。Chrome 159 にはこの機能が無いので、文字の一覧と詳細の代わりにそのことを伝える文が出ます。

`unpack` を渡すと、どのブラウザーでも一覧と詳細を表示できます。Brotli を展開できるパッケージならどれでも使えます。たとえば `brotli-dec-wasm` は約 200 kB で、次のように関数の中で import すると、WOFF2 を開くまで読み込まれません。

```js nocheck
const unpack = async (packed) => {
  const { default: brotli } = await import('brotli-dec-wasm');
  return (await brotli).decompress(packed);
};
```

## ほかの人が作ったフォント {#fonts-from-other-people}

ブラウザーはフォントを使う前に中身を検査し、壊れているものは使いません。ビューアーも名前や文字をファイルから読むときに自分で検査し、意味の通らないバイトは無いものとして扱います。名前は文字として表示するだけです。ライセンスのアドレスは `http://` か `https://` で始まるときだけリンクになります。

フォントを表示できなかった理由は `onError` で受け取れます。`missing`、`network`、`invalid` のどれかです。

## コメント {#comments}

`comments` を渡すと、1 つの文字にも、フォント全体にもコメントを付けられます。

```tsx file=src/CommentedFont.tsx
import { FontViewer, type CommentThread, type FontPlace } from '@soroe/ui/react';
import { useState } from 'react';

export default function CommentedFont() {
  const [threads, setThreads] = useState<CommentThread<FontPlace>[]>([]);
  const onAdd = (words: string, place: FontPlace) => {
    const id = crypto.randomUUID();
    setThreads([
      ...threads,
      { id, place, entries: [{ id, name: 'You', mine: true, text: words }] },
    ]);
  };
  return <FontViewer src="/fonts/our-font.woff" comments={{ threads, onAdd }} />;
}
```

- 文字を選び、その下の「コメント」を押します。文字の一覧を開いているときは、コメントの一覧のプラスを押しても同じです。見本と詳細を開いているときのプラスでは、フォント全体へのコメントになります
- `FontPlace` は `{ character: 'Q' }` のように文字を持ちます。フォント全体なら `{}` です
- 未解決のコメントがある文字には、角に印が付きます。一覧でコメントを選ぶと、その文字に移動します
- 新しいフォントにその文字が無くなっても、コメントは一覧に残り、文字が無いことを伝える文が出ます
- `comments` を渡したビューアーの高さは 560 px です。`className` で別の高さにできます

`comments` に渡せるほかのものは、[コメント](./comments.md#what-the-app-gives)のページにあります。

## ファイルのプレビューで開く {#in-a-file-preview}

`fontFiles` を使うと、[`FilePreview`](./files.md#with-viewers) で 50 MB までのフォントを開けます。例: `viewers={[fontFiles]}`

## しないこと {#what-it-does-not-do}

合字やスモールキャピタルのように、対応する文字を持たない字形は一覧に出ません。フォントの機能を切り替えるスイッチもありません。機能の名前は詳細に並びます。

<!-- props: FontViewer -->

<!-- translated from: 80812591a334 -->
