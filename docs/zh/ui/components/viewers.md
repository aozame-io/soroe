# CSV 和 JSON 查看器（Viewers for CSV and JSON）

这些组件用来显示文本文件，不会修改文件。传入的是文件的文本内容，而不是它的地址。PDF 请用 [`PdfViewer`](../pdf.md)，Markdown 请用 [`Markdown`](../markdown.md)。

## 像电子表格一样的表格 {#a-table-as-a-spreadsheet-shows-it}

`CsvViewer` 用表格显示 CSV 或 TSV 文件：点击标题即可排序，还可以搜索和复制。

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

- 分隔符根据开头几行判断：逗号、制表符、分号或 `|`。如果是其他字符，请传入 `separator`
- 第一行是标题。传入 `header={false}` 时，第一行也是数据，各列命名为 A、B、C
- 只含数字的列按数值大小排序，并靠单元格末端对齐。`007` 这样的编号视为文本。无论升序还是降序，空单元格都排在最后
- 搜索后只保留包含所有词语的行。行首的编号仍是文件中的编号
- 高度为 480 像素；如果所在位置更矮，则与之相同。可以用 `className` 指定其他高度
- 文件会一次读完并整个留在内存中，因此非常大的文件需要稍等片刻。只绘制可见的部分，50,000 行与 50 行滚动起来一样顺畅。若有数百万行，所需高度会超出浏览器的上限

| 操作                       | 鼠标或手指              | 按键                     |
| -------------------------- | ----------------------- | ------------------------ |
| 选择一个单元格             | 点击                    | 方向键                   |
| 选择多个单元格             | 拖动，或按住 Shift 点击 | Shift 加方向键           |
| 选择整行                   | 点击行号                |                          |
| 选择全部，包括标题         |                         | Ctrl+A 或 Cmd+A          |
| 复制                       | 表格下方的“复制”        | Ctrl+C 或 Cmd+C          |
| 移到行首或行尾             |                         | Home、End                |
| 移到第一个或最后一个单元格 |                         | Ctrl 或 Cmd 加 Home、End |
| 排序                       | 点击标题                | 在标题上按 Enter         |

复制多个单元格时，单元格之间用制表符分隔，因此可以作为单元格粘贴到电子表格中。超过 500 万个单元格时无法复制，表格下方会给出提示。单元格放不下的文字会被截断，所选单元格的全部内容显示在表格下方。

如果应用要使用这些数据，`parseCsv` 会按行返回文本数组。`numberIn` 返回单元格中的数字：`1,200.5` 就是 1200.5。

传入 `comments` 后，可以对单元格发表评论：[对文件的评论](./comments.md#in-the-viewers-for-csv-and-json)。

<!-- props: CsvViewer -->

## JSON 树 {#a-tree-of-json}

`JsonViewer` 把 JSON 显示为可以展开和收起的树。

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

- 按文件中的写法显示，保留 `JSON.parse` 会丢失的内容：长数字的所有位数、`8.50` 末尾的 0、键的顺序，以及出现两次的键
- 搜索会查找键和值。按 Enter 转到下一个结果，按 Shift+Enter 回到上一个结果
- 树的下方显示所选值的全部内容及其路径：`$.items[0].price`。两者都可以复制
- 如果文本不是 JSON，会指出出错的行和列。`tsconfig.json` 中那样的注释不属于 JSON
- 每行一个值的文件（JSON Lines）显示为一个列表
- 超过 100 个值的列表按每组 100 个分组。“全部展开”最多展开到 5,000 行

要显示程序中的值，请传入 `JSON.stringify(value)`。

传入 `comments` 后，可以对值发表评论：[对文件的评论](./comments.md#in-the-viewers-for-csv-and-json)。

<!-- props: JsonViewer -->

## 存储中的文件 {#files-of-a-storage}

`csvFiles` 和 `jsonFiles` 可以在 [`FilePreview`](./files.md#with-viewers) 和 `FileContent` 中打开这些文件。获取文件，以及在失败或文件过大时给出提示，都由这两个组件负责。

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

- `csvFiles` 打开 `.csv` 和 `.tsv`；`jsonFiles` 打开 `.json`、`.jsonl`、`.ndjson`、`.geojson` 和 `.webmanifest`
- 如需其他扩展名或 props，可以用同样的组件编写自己的查看器，例如 `{ ...csvFiles, endings: ['txt'] }`

## 其他来源的行 {#rows-from-elsewhere}

`SheetView` 是 `CsvViewer` 中的表格部分，不带搜索。用于来自数据库或电子表格的行。`rows` 可以是按行排列的文本数组，也可以是行数加上一个返回单元格文本的函数。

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

- `frozen` 指定的行和列始终可见，除非它们会占去一半以上的空间
- `merges` 是合并的单元格。高度为 0 的行和宽度为 0 的列会隐藏
- `cellStyle` 决定单元格的颜色和边框，`cell` 绘制单元格的内容。如果颜色来自文件，请加上 `paper`：在深色主题中表格也会保持浅色
- 内容不变时，请让 `columns`、`rowHeight` 和其他函数保持不变，因为每一行都要读取它们
- 传入 `onSort` 后，点击标题即可排序。行的顺序由应用决定，可以使用 [`sortRows`](./data.md#sorting-and-filtering)
- `mark` 在单元格末尾放置内容，`actions` 是“复制”旁的按钮，`onChoose` 告知选择了哪个单元格，`goTo` 让某个单元格进入视野。用它们可以加入[评论](./comments.md#in-a-viewer-of-your-own)

要编辑单元格，请用 [`DataGrid`](./data.md#a-table-to-edit)；较短的列表请用 [`DataTable`](./data.md#sorting-and-filtering)。

<!-- props: SheetView -->

<!-- translated from: dba9889824a0 -->
