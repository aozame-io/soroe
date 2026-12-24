# Excel と Word のビューアー {#excel-and-word-viewers}

`@soroe/office` は Excel と Word のファイルの中身を、Soroe UI の見た目で読めるように表示します。Soroe UI とは別のパッケージなので、こうしたファイルを使わないアプリには何も入りません。

> `@soroe/office` はまだ npm にありません。名前を登録したあとの最初の版から入ります。それまではリポジトリの
> `packages/office` にあります。

```sh
bun add @soroe/office @soroe/ui
```

```tsx file=src/Files.tsx
import { DocxViewer, XlsxViewer } from '@soroe/office/react';

export default function Files() {
  return (
    <>
      <XlsxViewer src="/files/sales.xlsx" label="Sales by shop" download />
      <DocxViewer src="/files/report.docx" label="Report" download />
    </>
  );
}
```

ファイルはブラウザーの中でこのパッケージが読みます。サーバーには何も送らず、ほかのライブラリをインストールする必要もありません。

中身を読むためのもので、Excel や Word の印刷をそのまま写すものではありません。使う前に[表示しないもの](#what-is-not-shown)を確かめてください。ページの見た目が大事なら、ファイルを PDF にして [PDF ビューアー](./pdf.md)で表示します。

[カタログ](https://aozame-io.github.io/soroe/demo/ui/)では両方のビューアーを試せます。5 万行のブックもあります。

## ファイル {#the-file}

`src` にはファイルのアドレスか、ファイルのバイト列（`Uint8Array`、`ArrayBuffer`、`Blob`）を渡します。バイト列は、利用者が選んだファイルや、アプリが自分で取ってきたファイルに使います。
ファイルが同じあいだは同じオブジェクトを渡してください。新しいオブジェクトを渡すと、ファイルを開き直します。
同じアドレスの `URL` と、同じメモリーを見る `Uint8Array` の 2 つは、アプリが描くたびに作り直してもかまいません。

読めるのは、Excel では `.xlsx`、`.xlsm`、`.xltx`、`.xltm`、Word では `.docx`、`.docm`、`.dotx`、`.dotm` のファイルです。古い `.xls` と `.doc` は読めず、ビューアーがそのことを表示します。

ビューアーの高さは 640 ピクセルです。`className` で別の高さにできます。

`download` を付けると、読んだファイルをそのまま保存するボタンが出ます。文字列を渡すと保存するファイルの名前になり、`true` なら名前はアドレスから決まります。

## Excel のファイル {#excel-files}

シートはセルの下のタブで切り替えます。隠してあるシートは出ません。日付、時刻、金額、パーセント、分数、和暦などの値は、Excel と同じ書き方で表示します。
太字と文字の色、塗りつぶし、罫線、配置、セルの結合、幅と高さ、隠した行と列、固定した行はファイルのとおりです。

数式のセルにはファイルに保存されている結果を表示します。計算はしません。プログラムが結果を入れずに書き出したファイルでは、Excel で一度開いて保存するまで、そのセルは空のままです。

`sheet` に名前を渡すとそのシートを表示し、読者がシートを移ると `onSheetChange` が呼ばれます。シートの名前の一覧は `onLoad` で受け取れます。

```tsx file=src/Sales.tsx
import { XlsxViewer } from '@soroe/office/react';
import { useState } from 'react';

export default function Sales() {
  const [sheet, setSheet] = useState('April');
  return (
    <>
      <p>You are reading: {sheet}</p>
      <XlsxViewer
        src="/files/sales.xlsx"
        label="Sales by shop"
        sheet={sheet}
        onSheetChange={setSheet}
      />
    </>
  );
}
```

描くのは見えているセルだけなので、長いシートも短いシートと同じようにスクロールできます。

## Word のファイル {#word-files}

文書は場所の幅に合わせた 1 枚の長い紙になります。見出し、番号の付いたリスト、表、画像、リンク、脚注、ルビ、簡単な数式を表示します。書き手がページを区切った所には破線が入ります。

変更履歴はすべて承認したものとして表示します。足した文字は出て、消した文字は出ません。

見出し、リスト、表は本物の要素なので、スクリーンリーダーで順にたどれます。注の番号を押すと注へ、注の後ろの矢印を押すと本文へ移動します。

## コメント {#comments}

`comments` を渡すと、ブックのセルと文書の文章にコメントを付けられます。ほかのビューアーと同じように、コメントを保存するのはアプリです。アプリが渡すものと受け取るものは[ファイルへのコメント](./components/comments.md)にあります。

```tsx file=src/Review.tsx
import { DocxViewer, type DocxPlace } from '@soroe/office/react';
import type { CommentThread } from '@soroe/ui/react';
import { useState } from 'react';

export default function Review() {
  const [threads, setThreads] = useState<CommentThread<DocxPlace>[]>([]);
  const onAdd = (text: string, place: DocxPlace) => {
    const id = crypto.randomUUID();
    setThreads([...threads, { id, place, entries: [{ id, name: 'You', mine: true, text }] }]);
  };
  return <DocxViewer src="/files/report.docx" label="Report" comments={{ threads, onAdd }} />;
}
```

- ブックではセルを選んで表の下のボタンを押す。`XlsxPlace` は、シートの名前の `sheet` と、`B12` のように Excel と同じ書き方をしたセルの名前の `cell` を持つ。結合したセルは左上のセルとして扱う
- 文書では文章を選んで横に出るボタンを押すか、一覧のプラスを押してから段落を押す。`DocxPlace` は、段落、表、注を 1 から数えた番号の `block` を持つ

コメントした文章は場所と一緒に保存するので、新しいファイルに替えてもコメントは同じ文章に付いていきます。文章が無くなったり変わったりしたコメントは、そのことを示して一覧に残します。
ブックではシートを一度開いたときにそのシートの分が分かります。名前の変わったシートのコメントは、場所が無くなったものとして扱います。

コメントはファイルとは別に保存します。Excel や Word がファイルの中に保存したコメントは読まず、ファイルへの書き込みもしません。

## ファイルのプレビューで使う {#in-a-preview-of-files}

`xlsxFiles` と `docxFiles` を [`FilePreview`](./components/files.md#with-viewers) の `viewers` に渡すと、拡張子に合うファイルがこのビューアーで開きます。

```tsx file=src/Preview.tsx
import { docxFiles, xlsxFiles } from '@soroe/office/react';
import { FilePreview, type FileItem } from '@soroe/ui/react';

type Props = { files: FileItem[]; open: string | undefined; onOpen: (id?: string) => void };

export default function Preview({ files, open, onOpen }: Props) {
  return (
    <FilePreview
      items={files}
      current={open}
      onCurrent={onOpen}
      viewers={[xlsxFiles, docxFiles]}
      source={(file) => `/files/${file.id}`}
    />
  );
}
```

## 表示しないもの {#what-is-not-shown}

- 両方: ファイルで指定されたフォント（文字はアプリのフォントで表示）、図形、グラフ、EMF・WMF・SVG の画像
- Excel: 画像、ファイルに保存されたコメント、条件付き書式の色、テーブルのスタイルの縞模様、フィルター、グループ化。画像やグラフがあるシートでは、表示していないことを下に書く
- Word: ファイルに保存されたコメント、印刷したときの行とページの切れ目、ヘッダーとフッター、段組み、画像のまわりへの文字の回り込み

検索と拡大はまだありません。パスワードの付いたファイルは開けません。

## 知らない人から届いたファイル {#files-from-strangers}

ファイルは誰から届くか分からないので、ビューアーは表示するものだけを取り出します。

- マクロは読まないので、動くこともない
- ファイルの外にあるものは取りに行かない。ファイルがアドレスだけを持つ画像は読み込まない
- リンクが開くのは Web とメールのアドレス（`http`、`https`、`mailto`）だけ。別のタブで開き、そのタブからアプリは操作できない
- ファイルの中身は文字としてページに置き、HTML としては扱わない
- 展開すると極端に大きくなるファイルや、際限なく入れ子になったファイルは、メモリーを使い切る前に読むのをやめる

開けるのは 100 MB までのファイルで、プレビューでは 50 MB までです。中身がとても多いファイルでは始めの部分だけを表示し、そのことを書き添えます。上限はシート 1 枚で 50 万セル、文書で段落と表を合わせて 2 万個です。

## 読み込みと失敗 {#loading-and-failures}

ファイルを読むあいだは、少し待ってからそのことを表示します。すぐに読めるファイルで表示が一瞬だけ出るのを避けるためです。表示できないときは理由を伝え、もう一度試せば直るかもしれないときにはそのためのボタンも出します。
アプリには `onError` で伝わります。`error.kind` は次のどれかです。

| `kind`     | 理由                                 |
| ---------- | ------------------------------------ |
| `missing`  | アドレスが 404 か 410 を返した       |
| `network`  | ファイルを取ってこられなかった       |
| `invalid`  | 別の種類のファイルか、壊れている     |
| `password` | パスワードで保護されている           |
| `old`      | Office 97〜2003 のファイル           |
| `large`    | ビューアーが開ける大きさを超えている |
| `unknown`  | そのほか                             |

## 言葉と言語 {#words-and-language}

言葉と、曜日や月の名前は `UiProvider` に従います。`locale` でビューアー 1 つの言語を決められ、`words` で言葉を 1 つずつ置き換えられます（`words={{ download: 'Save' }}`）。

## サーバーで描くとき {#on-a-server}

バンドラーでアプリをビルドするなら、スタイルはビューアーと一緒に入ります。hono/jsx がサーバーで描くページで、CSS をバンドラーに通さないなら、`<OfficeStyles />` をページに 1 回置きます。
ビルドをしないページでは `@soroe/ui/styles.css` のあとに `@soroe/office/styles.css` をリンクします。

## Props {#props}

### XlsxViewer {#xlsxviewer}

<!-- props: XlsxViewerProps -->

### DocxViewer {#docxviewer}

<!-- props: DocxViewerProps -->

<!-- translated from: 9c68932312a9 -->
