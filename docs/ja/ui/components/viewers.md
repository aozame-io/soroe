# CSV と JSON のビューアー（Viewers for CSV and JSON）

テキストのファイルを見せる部品です。ファイルは変えません。ファイルのアドレスではなく、中身のテキストを渡します。PDF には [`PdfViewer`](../pdf.md)、Markdown には [`Markdown`](../markdown.md) があります。

## 表計算ソフトのような表 {#a-table-as-a-spreadsheet-shows-it}

`CsvViewer` は CSV と TSV のファイルを表で見せます。見出しを押すと並べ替えられ、検索とコピーもできます。

```tsx file=src/Stock.tsx live=420
import { CsvViewer } from '@soroe/ui/react';

const TEXT = `Name,State,Count,Price
Coffee beans,In stock,12,8.50
Paper filters,Ordered,0,3.20
Oat milk,Sold out,0,2.40
Sugar,In stock,"1,200",0.90`;

export default function Stock() {
  return <CsvViewer label="Stock" text={TEXT} />;
}
```

- 区切りの文字は最初の数行から判断します。対応しているのはカンマ、タブ、セミコロン、`|` です。ほかの文字のときは `separator` で渡します
- 1 行目は見出しになります。`header={false}` を渡すと 1 行目もデータになり、列の名前は A、B、C になります
- 数だけの列は数の大きさで並べ替え、セルの右端にそろえます。`007` のような番号は文字として扱います。空のセルは昇順でも降順でも最後に来ます
- 検索すると、入れた言葉を全部含む行だけが残ります。行の先頭の番号はファイルでの番号のままです
- 高さは 480 ピクセルです。置いた場所がそれより低いときは、その高さに合わせます。変えるときは `className` で指定します
- ファイルは一度に全部読んでメモリに置くので、とても大きいファイルでは少し待ちます。描くのは見えている所だけなので、5 万行でも 50 行と同じようにスクロールできます。何百万行にもなると、ブラウザーが作れる高さを超えます

| すること               | マウスや指                   | キー                     |
| ---------------------- | ---------------------------- | ------------------------ |
| 1 つのセルを選ぶ       | 押す                         | 矢印                     |
| いくつかのセルを選ぶ   | ドラッグするか、Shift と押す | Shift と矢印             |
| 1 行を選ぶ             | 行の番号を押す               |                          |
| 見出しも含めて全部選ぶ |                              | Ctrl+A か Cmd+A          |
| コピーする             | 表の下の「コピー」           | Ctrl+C か Cmd+C          |
| 行の端へ移る           |                              | Home、End                |
| 最初か最後のセルへ移る |                              | Ctrl か Cmd と Home、End |
| 並べ替える             | 見出しを押す                 | 見出しで Enter           |

いくつかのセルをコピーするとタブ区切りになり、表計算ソフトにセルとして貼り付けられます。500 万個を超えるセルはコピーできず、表の下にそう出ます。セルに入りきらない文字は途中で切れますが、選んだセルの全文が表の下に出ます。

アプリの中で値を使うときは `parseCsv` で行ごとの文字の配列にします。`numberIn` はセルに入っている数を返します。`1,200.5` なら 1200.5 です。

`comments` を渡すと、セルにコメントを付けられます。詳しくは[ファイルへのコメント](./comments.md#in-the-viewers-for-csv-and-json)を見てください。

<!-- props: CsvViewer -->

## JSON のツリー {#a-tree-of-json}

`JsonViewer` は JSON を開閉できるツリーで見せます。

```tsx file=src/Order.tsx live=420
import { JsonViewer } from '@soroe/ui/react';

const TEXT = `{
  "id": 90071992547409931234,
  "customer": { "name": "Aoi Tanaka", "phone": null },
  "items": [{ "name": "Coffee beans", "price": 8.50 }]
}`;

export default function Order() {
  return <JsonViewer label="Order" text={TEXT} />;
}
```

- ファイルに書いてあるとおりに見せます。`JSON.parse` では失われる、長い数の全部の桁、`8.50` の末尾の 0、キーの順番、2 回出てくるキーも残ります
- 検索はキーと値の両方を探します。Enter で次の結果、Shift+Enter で前の結果に移ります
- ツリーの下に、選んだ値の全文と、そこまでのパス（`$.items[0].price`）が出ます。どちらもコピーできます
- JSON として読めないときは、誤りのある行と文字の位置を出します。`tsconfig.json` にあるようなコメントは JSON では誤りです
- 1 行に 1 つずつ値を書いたファイル（JSON Lines）は 1 つのリストとして見せます
- 値が 100 個を超えるリストは 100 個ずつまとめます。「すべて開く」で開くのは 5,000 行までです

プログラムの中の値を見せるときは `JSON.stringify(value)` を渡します。

`comments` を渡すと、値にコメントを付けられます。詳しくは[ファイルへのコメント](./comments.md#in-the-viewers-for-csv-and-json)を見てください。

<!-- props: JsonViewer -->

## ストレージのファイル {#files-of-a-storage}

`csvFiles` と `jsonFiles` を渡すと、これらのファイルを [`FilePreview`](./files.md#with-viewers) と `FileContent` で開けます。ファイルの取り込みと、失敗や大きすぎるときの表示は `FilePreview` と `FileContent` がします。

```tsx file=src/StoredFiles.tsx
import { csvFiles, FilePreview, jsonFiles, type FileItem } from '@soroe/ui/react';

type Props = { files: FileItem[]; open: string | undefined; onOpen: (id?: string) => void };

export default function StoredFiles({ files, open, onOpen }: Props) {
  return (
    <FilePreview
      items={files}
      current={open}
      onCurrent={onOpen}
      viewers={[csvFiles, jsonFiles]}
      source={(file) => `/files/${file.id}`}
    />
  );
}
```

- `csvFiles` は `.csv` と `.tsv` を、`jsonFiles` は `.json`、`.jsonl`、`.ndjson`、`.geojson`、`.webmanifest` を開きます
- ほかの拡張子や props で使うときは、同じ部品で自分のビューアーを書きます。例: `{ ...csvFiles, endings: ['txt'] }`

## ほかから来た行 {#rows-from-elsewhere}

`SheetView` は `CsvViewer` の表だけの部品で、検索はありません。データベースや表計算ソフトから来た行に使います。`rows` には、文字の配列を行ごとに渡すか、行の数と、セルの文字を返す関数を渡します。

```tsx file=src/Numbers.tsx live=420
import { SheetView, type SheetColumn } from '@soroe/ui/react';

const COLUMNS: SheetColumn[] = [
  { id: 'number', title: 'Number', end: true },
  { id: 'square', title: 'Square', end: true },
  { id: 'cube', title: 'Cube', end: true },
];
const ROWS = {
  count: 100_000,
  text: (row: number, column: number) => String((row + 1) ** (column + 1)),
};

export default function Numbers() {
  return <SheetView label="Numbers" columns={COLUMNS} rows={ROWS} frozen={{ columns: 1 }} />;
}
```

- `frozen` で指定した行と列はスクロールしても残ります。場所の半分より大きくなるときは固定しません
- `merges` は結合したセルです。高さが 0 の行と幅が 0 の列は隠れます
- `cellStyle` でセルの色と罫線を、`cell` でセルの中身を決めます。色がファイルから来るときは `paper` を付けると、ダークテーマでも表が明るいままになります
- `columns`、`rowHeight`、ほかの関数は、内容が変わらないあいだは同じものを渡します。どれも行ごとに読むためです
- `onSort` を渡すと、見出しで並べ替えられるようになります。行を並べ替えるのはアプリです。[`sortRows`](./data.md#sorting-and-filtering) が使えます
- `mark` はセルの端に印などを置き、`actions` は「コピー」の横にボタンを足します。`onChoose` は選ばれたセルを知らせ、`goTo` は渡したセルを見える所に出します。これらを使うと[コメント](./comments.md#in-a-viewer-of-your-own)を付けられます

セルを編集するなら [`DataGrid`](./data.md#a-table-to-edit)、短い一覧なら [`DataTable`](./data.md#sorting-and-filtering) を使います。

<!-- props: SheetView -->

<!-- translated from: dba9889824a0 -->
