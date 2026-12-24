# Viewers for CSV and JSON

They show a file that is text, and never change it. Give them the text itself, not its address. For a PDF there is the
[`PdfViewer`](../pdf.md), and for Markdown the [`Markdown`](../markdown.md) component.

## A table as a spreadsheet shows it

`CsvViewer` shows a CSV or TSV file: sorted by a press on a title, searched, and copied from.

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

- What is between the cells is told from the first rows: a comma, a tab, a semicolon or `|`. Give `separator` when it is
  something else
- The first row holds the titles. With `header={false}` it is data too, and the columns are called A, B, C
- A column with nothing but numbers is sorted by their amount, and stands at the end of its cells. Codes such as `007`
  are texts. Empty cells come last in both directions
- The search keeps the rows that have all the words in them. The numbers in front of the rows stay those of the file
- It is 480 pixels high, or as high as its place if that is less. Give another height with `className`
- The file is read at once and kept whole, so a very large one takes a moment. Only what is in sight is drawn: 50,000
  rows scroll as well as 50. Browsers cannot make a page part as high as millions of rows would need

| What                           | With the pointer            | With the keys              |
| ------------------------------ | --------------------------- | -------------------------- |
| One cell                       | A press, or a tap           | Arrows                     |
| Several cells                  | Drag, or a press with Shift | Shift with an arrow        |
| A whole row                    | A press on its number       |                            |
| All cells, with the titles     |                             | Ctrl+A or Cmd+A            |
| Copy them                      | `Copy` below the table      | Ctrl+C or Cmd+C            |
| To the ends of the row         |                             | Home, End                  |
| To the first and the last cell |                             | Ctrl or Cmd with Home, End |
| Sort                           | A press on the title        | Enter on the title         |

Several cells are copied with tabs between them, so that a spreadsheet takes them as cells. More than 5 million cells
are not copied: the line below the table says so. A cell that is too narrow
for its text cuts it: the whole text of the chosen cell shows below the table.

`parseCsv` gives the rows as lists of texts, for what your app does with them. `numberIn` tells the number that a cell
holds: `1,200.5` is 1200.5.

Give it `comments`, and people can comment on its cells: [Comments on files](./comments.md#in-the-viewers-for-csv-and-json).

<!-- props: CsvViewer -->

## A tree of JSON

`JsonViewer` shows JSON as a tree that opens and closes.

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

- It shows what the file says, where `JSON.parse` would lose some of it: all digits of a long number, `8.50` with its
  zero, the keys in their order, and a key that is there twice
- The search goes through keys and values. Enter goes to the next result, and Shift+Enter to the one before
- Below the tree is the whole of the chosen value, and the way to it: `$.items[0].price`. Both can be copied
- Where the text is not JSON, it says so with the line and the column. Comments, as in `tsconfig.json`, are not JSON
- Several values on a line each (JSON Lines) are shown as one list
- A list of more than 100 values comes in groups of 100. `Open all` stops at 5,000 rows

For a value of your program, give `JSON.stringify(value)`.

Give it `comments`, and people can comment on its values: [Comments on files](./comments.md#in-the-viewers-for-csv-and-json).

<!-- props: JsonViewer -->

## Files of a storage

`csvFiles` and `jsonFiles` open these files in a [`FilePreview`](./files.md#with-viewers) and in a `FileContent`, which fetch
them and say when one did not come or is too large.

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

- `csvFiles` opens `.csv` and `.tsv`; `jsonFiles` opens `.json`, `.jsonl`, `.ndjson`, `.geojson` and `.webmanifest`
- For other endings or props write your own with the same parts: `{ ...csvFiles, endings: ['txt'] }`

## Rows from elsewhere

`SheetView` is the table of `CsvViewer` alone, without the search. Use it for rows that come from a database or a
spreadsheet. `rows` are lists of texts, or how many rows there are and a function that gives the text of a cell.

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

- `frozen` rows and columns stay in sight, unless they would take more than half of the room
- `merges` are cells that are one. A row with a height of 0 and a column with a width of 0 are hidden
- `cellStyle` gives a cell its colors and lines, and `cell` draws what is in it. When the colors come from a file, add
  `paper`: the table then stays light in the dark theme
- Keep `columns`, `rowHeight` and the other functions the same while nothing changes: they are read for every row
- `onSort` makes the titles sort. The order of the rows is up to you: [`sortRows`](./data.md#sorting-and-filtering) helps
- `mark` puts something at the end of a cell, `actions` are buttons beside `Copy`, `onChoose` tells which cell was
  chosen, and `goTo` brings one into sight. With them you can add [comments](./comments.md#in-a-viewer-of-your-own)

To change cells use a [`DataGrid`](./data.md#a-table-to-edit), and for a short list of things a
[`DataTable`](./data.md#sorting-and-filtering).

<!-- props: SheetView -->
