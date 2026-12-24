# PDF ビューアー {#pdf-viewer}

`@soroe/pdf` は PDF を Soroe UI の見た目で表示します。ページをスクロールし、めくり、拡大でき、文字を選んでコピーし、検索できます。ページの小さな絵の一覧と、ファイルを保存するボタンもあります。
Soroe UI とは別のパッケージなので、PDF を使わないアプリには何も入りません。

> `@soroe/pdf` はまだ npm にありません。名前を登録したあとの最初の版から入ります。それまではリポジトリの
> `packages/pdf` にあります。

```sh
bun add @soroe/pdf @soroe/ui pdfjs-dist
```

```tsx file=src/Report.tsx
import { PdfViewer } from '@soroe/pdf/react';

export default function Report() {
  return <PdfViewer src="/files/report.pdf" label="Quarterly report" download />;
}
```

ファイルを読むのは [pdf.js](https://mozilla.github.io/pdf.js/)（`pdfjs-dist`、Apache-2.0）です。pdf.js は `@soroe/pdf` の中には入っていません。
`@soroe/pdf` と並べてインストールし、好きなときに更新できます。pdf.js が読み込まれるのは、アプリの起動時ではなく最初のビューアーが現れたときです。

[カタログ](https://aozame-io.github.io/soroe/demo/ui/)では短いファイル、日本語のファイル、500 ページのファイルでビューアーを試せます。

## ファイル {#the-file}

`src` にはファイルのアドレスか、ファイルのバイト列（`Uint8Array`、`ArrayBuffer`、`Blob`）を渡します。バイト列は、利用者が選んだファイルや、アプリが自分で取ってきたファイルに使います。
ファイルが同じあいだは同じオブジェクトを渡してください。新しいオブジェクトを渡すと、ファイルを開き直します。
同じアドレスの `URL` と、同じメモリーを見る `Uint8Array` の 2 つは、アプリが描くたびに作り直してもかまいません。

```tsx file=src/Picked.tsx
import { PdfViewer } from '@soroe/pdf/react';
import { useState } from 'react';

export default function Picked() {
  const [file, setFile] = useState<File>();
  return (
    <>
      <input
        type="file"
        accept="application/pdf"
        aria-label="A PDF to show"
        onChange={(event) => setFile(event.currentTarget.files?.[0])}
      />
      {file === undefined ? null : <PdfViewer src={file} label={file.name} />}
    </>
  );
}
```

ビューアーの高さは 640 ピクセルです。`className` でほかの高さにできます。

## 日本語のファイルと大きなファイル {#japanese-files-and-large-ones}

pdf.js には、アプリが配るファイルが 2 種類あります。これらが無くても、ラテン文字のファイルの多くは表示できます。

```sh
mkdir -p public/pdfjs
cp -r node_modules/pdfjs-dist/{cmaps,standard_fonts,wasm,iccs} public/pdfjs/
cp node_modules/pdfjs-dist/build/pdf.worker.min.mjs public/pdfjs/
```

```tsx file=src/Japanese.tsx
import { PdfViewer } from '@soroe/pdf/react';

export default function Japanese() {
  return (
    <PdfViewer
      src="/files/report.pdf"
      label="四半期レポート"
      assets="/pdfjs/"
      worker="/pdfjs/pdf.worker.min.mjs"
    />
  );
}
```

- `assets`: 日本語・中国語・韓国語の文字には `cmaps/` が要ります。フォントを埋め込んでいないファイルには `standard_fonts/` が要ります。
  スキャンしたページの一部には `wasm/` が、一部の色には `iccs/` が要ります。
- `worker`: 渡すと、ファイルを別のスレッドで読むので、そのあいだも画面は軽いままです。渡さないと、大きなファイルを開くあいだ画面が少し止まります。

`pdfjs-dist` を更新したら、もう一度コピーしてください。worker は `pdfjs-dist` と同じバージョンでなければなりません。
`worker` は pdf.js の `GlobalWorkerOptions.workerSrc` を設定します。この設定はページに 1 つなので、アプリが自分でも pdf.js を使っている場合はどちらも同じ worker を使います。

## 長いファイル {#long-files}

どのページにも最初から置き場所があるので、スクロールバーはすぐに正しい長さになります。描くのは見えているページとその上下の 1 ページずつだけで、
遠く離れたページは手放します。1000 ページのファイルでも、キャンバスの数は 5 ページのファイルと変わりません。

バーのページ番号はビューアーをいちばん広く占めているページの番号です。`page` でページに移動でき、`onPageChange` で読者が今どこにいるかが分かります。

```tsx file=src/Contract.tsx
import { PdfViewer } from '@soroe/pdf/react';
import { useState } from 'react';

export default function Contract() {
  const [page, setPage] = useState(12);
  return (
    <>
      <p>Page {page}</p>
      <PdfViewer src="/files/contract.pdf" label="Contract" page={page} onPageChange={setPage} />
    </>
  );
}
```

ページを読み込むまでは、その置き場所は最初のページの大きさです。とても大きなページはスマートフォンでも持てるように少ないピクセルで描きます。

## 拡大 {#zoom}

`zoom` は `width`（ページが幅いっぱいになる。初めの値）、`page`（1 ページ全体が見える）、倍率のどれかです。倍率は `1` が 100% で、25% から 500% までです。
`width` と `page` はどちらも最初のページの大きさで決めるので、大きさの違うページが混ざったファイルを読んでいるあいだも倍率は飛びません。

倍率が変わっても、ビューアーの幅が変わっても、読んでいる場所はいちばん上に留まります。

| 使うもの                                | 起きること                                             |
| --------------------------------------- | ------------------------------------------------------ |
| ボタンと一覧                            | 1 段階、または選んだ倍率か合わせ方                     |
| ページの上での `+` と `-`               | 1 段階                                                 |
| Ctrl とホイール、トラックパッドのピンチ | 少しずつ拡大・縮小する。ポインターの下の場所は動かない |
| タッチ画面での 2 本の指                 | 指を開いた分だけ拡大し、閉じた分だけ縮小する           |

`Ctrl` と `+` はブラウザーの拡大のままです。ページの上で 2 本の指を動かすとページだけが拡大・縮小され、指のあいだにあった場所は指のあいだに留まります。
ページの外ではいつもどおり画面全体が拡大されます。`onZoomChange` で、読者が選んだ値がアプリに伝わります。

## 文字、キーボード、スクリーンリーダー {#text-keyboard-and-screen-readers}

ページの文字は絵の上に重ねてあるので、選んでコピーでき、スクリーンリーダーでも読めます。文字の無いスキャンしたページは絵だけです。

Tab でバーのボタンと入力欄を順に移動できます。バーは名前の付いたグループです。ページの部分にも Tab で移動でき、矢印キー、Page Up、Page Down、Home、End でスクロールします。
`label` がビューアーの名前になり、ページにも 1 つずつ名前（「ページ 3」）が付きます。

## 検索 {#search}

バーの虫めがねのボタンを押すと、検索の行が開きます。検索するのはファイル全体で、描いていないページも含みます。
ビューアーの中では Ctrl+F と ⌘F でも開きます。ブラウザーの検索では見えているページしか見つからないからです。行が開いているあいだは、同じキーでブラウザーの検索が開きます。

- 行には見つかった数と今いる場所が出ます（「3 / 12 件」）。描いてあるページでは見つかった場所すべてに色が付き、今いる場所はより濃い色になります。
- Enter で次の場所へ、Shift+Enter で前の場所へ進みます。最後の次は最初に戻ります。Escape で行を閉じます。
- 大文字と小文字は区別しません。全角と半角の英数字も区別しません（`ＡＢＣ` で `abc` が見つかります）。行の終わりは空白として扱います。
  日本語・中国語・韓国語の中では行の終わりを無いものとして扱うので、次の行に続く言葉も見つかります。
- 文字の無いスキャンしたページからは何も見つかりません。

`search={false}` で検索を外せます。

## ページの小さな絵 {#small-pictures-of-the-pages}

バーの最初のボタンを押すと、全ページの小さな絵が並んだ列が出ます。絵を押すとそのページへ移動し、今いるページには印が付きます。
`thumbnails="open"` なら列は最初から出ていて、`thumbnails={false}` ならボタンが無くなります。

ページと同じく、描くのは列に見えている絵だけです。キーボードでは、Tab は列の中で 1 回だけ、今いるページに止まります。
矢印キー、Page Up、Page Down、Home、End で列の中を移動し、Enter でそのページへ移動します。

列は幅を 120 ピクセル使います。スマートフォンでは使うときだけ開いて、終わったら閉じるのが向いています。

## リンク {#links}

ファイルの中のリンクは使えます。ファイルの中のページへのリンクを押すと、そのページへ移動します。
Web のアドレスとメールのアドレス（`http`、`https`、`mailto`）へのリンクは別のタブで開きます。開いたタブからアプリを操作することはできず、読者がどこから来たかも伝わりません。

ほかの種類のアドレス（`javascript:`、`data:`、`file:` など）はリンクになりません。ファイルのアクションを実行するリンクもリンクになりません。
`links={false}` ですべてのリンクを外せます。

スクリーンリーダーはリンクを行き先（「3 ページへ移動」、またはアドレス）で読み上げます。リンクの下の言葉はページの文字に入っています。

## コメント {#comments}

`comments` を渡すと、文章、場所、ページ全体にコメントを付けられます。コメントを保存するのはアプリです。新しいファイルに替えると同じ文章を探し直し、文章が無くなったコメントは、そのことを示して一覧に残します。
コードは[ファイルへのコメント](./components/comments.md)にあります。コメントの言葉は `locale` ではなく、`UiProvider` の `words` で決まります。コメントは PDF とは別に保存します。PDF の中に保存された注釈を読んだり、書き込んだりはしません。

## ファイルの保存 {#saving-the-file}

`download` を付けると、読み込んだままのファイルを保存するボタンが出ます。文字列を渡すと、それが保存するファイルの名前になります。`true` なら、名前はアドレスから決まります。

## 読み込み中と失敗 {#loading-and-failures}

ファイルを読んでいるあいだ、ビューアーは読み込み中であることを表示します。表示は少し待ってから出るので、すぐに読めるファイルでは一瞬だけ出ることがありません。
ファイルを開けないときは、理由と「もう一度試す」ボタンを表示します。アプリには `onLoad` と `onError` で伝わり、`error.kind` は次のどれかです。

| `kind`     | 理由                                                       |
| ---------- | ---------------------------------------------------------- |
| `missing`  | アドレスが 404 か 410 を返した                             |
| `network`  | ファイルを取ってこられなかった                             |
| `invalid`  | PDF ではないか、壊れている                                 |
| `password` | 保護されていて、`password` が無いか違う                    |
| `engine`   | pdf.js を読み込めなかった（`pdfjs-dist` は入っていますか） |
| `unknown`  | そのほか                                                   |

描けないページはその場所にそのことを表示し、そのページだけをもう一度試すボタンを出します。ほかのページはそのまま残ります。

## PDF の中のものは動かない {#nothing-in-a-pdf-runs}

ファイルの中のスクリプトは決して実行しません。pdf.js のうちスクリプトを動かす部分は読み込まないからです。フォームには入力できません。
リンクについてビューアーが読むのは、どこにあるかとどこへ行くかだけで、たどるのは[リンク](#links)に挙げた種類のアドレスだけです。
知らない人から届いた PDF も絵と文字とそのリンクとして表示するだけです。

## 言葉と言語 {#words-and-language}

言葉は `UiProvider` に従い、英語、日本語、中国語のどれかになります。`locale` でビューアー 1 つの言語を決められ、`words` で言葉を 1 つずつ置き換えられます（`words={{ download: 'Save' }}`）。

## サーバーで描くとき {#on-a-server}

バンドラーでアプリをビルドするなら、スタイルはビューアーと一緒に入ります。hono/jsx がサーバーで描くページで、CSS をバンドラーに通さないなら、`<PdfStyles />` をページに 1 回置きます。
ビルドをしないページでは `@soroe/ui/styles.css` のあとに `@soroe/pdf/styles.css` をリンクします。

## まだ無いもの {#not-here-yet}

フォーム、PDF の中に保存する注釈、ファイルの目次（しおり）、印刷はありません。
パスワードの付いたファイルは、アプリが `password` を渡せば開きます。ビューアーがパスワードを尋ねることはありません。

## Props {#props}

<!-- props: PdfViewerProps -->

<!-- translated from: fc9582e7e945 -->
