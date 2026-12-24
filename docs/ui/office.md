# Excel and Word viewers

`@soroe/office` shows Excel and Word files in the look of Soroe UI, to read what is in them. It is a package of its
own, so an app without such files carries none of it.

> `@soroe/office` is not on npm yet. It comes with the first version after its name is registered; until then it is in
> the repository, in `packages/office`.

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

The package reads the files itself, in the browser. Nothing is sent to a server, and there is no other library to
install.

They are for reading, not a copy of what Excel and Word print. See [what is not shown](#what-is-not-shown) before you
choose them; where the look of the page counts, make a PDF of the file and show it in the [PDF viewer](./pdf.md).

The [catalog](https://aozame-io.github.io/soroe/demo/ui/) shows both, with a workbook of 50,000 rows among them.

## The file

`src` is the address of the file, or its bytes (`Uint8Array`, `ArrayBuffer` or `Blob`), for a file that the user picked
or that the app fetched itself. Keep the same object while the file is the same: a new one opens the file again. Two
things may be made anew every time the app draws: a `URL` with the same address, and a `Uint8Array` over the same
memory.

Excel files end in `.xlsx`, `.xlsm`, `.xltx` or `.xltm`, and Word files in `.docx`, `.docm`, `.dotx` or `.dotm`. The older
`.xls` and `.doc` cannot be read, and the viewer says so.

A viewer is 640 pixels high unless `className` gives it another height.

`download` adds a button that saves the file as it was read. A text is the name of the saved file; with `true` the name
comes from the address.

## Excel files

The sheets are the tabs below the cells; hidden ones are left out. The values stand as Excel writes them: dates, times,
money, percentages, fractions and the years of the Japanese eras. Fonts in bold and in color, fills, lines, alignment,
merged cells, the widths and heights, hidden rows and columns and frozen rows are those of the file.

A formula shows the result that was saved with the file. Nothing is calculated. A file that a program wrote without the
results has empty cells there until Excel has opened and saved it.

`sheet` shows a sheet by its name, and `onSheetChange` tells where the reader went. `onLoad` gives the names of the
sheets.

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

Only the cells in sight are drawn, so a long sheet scrolls as a short one does.

## Word files

The document is one long sheet, as wide as there is room. Headings, lists with their numbers, tables, pictures, links,
footnotes, readings over characters (ruby) and simple formulas are shown. Where the author ended a page, a dashed line
stands.

Tracked changes are shown as if they were accepted: what was added is there, what was struck out is not.

Headings, lists and tables are real ones, so a screen reader can go by them. The sign of a note leads to the note, and
the arrow after the note leads back.

## Comments

With `comments`, people can comment on the cells of a workbook and on the words of a document. The app keeps the
comments, as in the other viewers: [Comments on files](./components/comments.md) says what it gives and what it is told.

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

- In a workbook people choose a cell and press the button below the table. An `XlsxPlace` has the name of the `sheet` and
  the `cell` as Excel names it: `B12`. Cells that are merged count as the first of them
- In a document they select text and press the button beside it, or press the plus in the list and then a paragraph. A
  `DocxPlace` has the `block`, the number of the paragraph, table or note from 1

The words that were commented on are kept with the place, so in a newer file the comment goes with them. When they are
gone or were changed, the comment stays in the list, which says so. In a workbook this is known of a sheet once it was
opened; when a sheet has another name, its comments count as gone.

The comments are kept beside the file: those that were saved in it by Excel or Word are not read, and none are written.

## In a preview of files

`xlsxFiles` and `docxFiles` go into the `viewers` of [`FilePreview`](./components/files.md#with-viewers). It then opens
these files by the ends of their names.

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

## What is not shown

- In both: fonts of the file (the text is in the font of your app), drawings, charts, and pictures as EMF, WMF or SVG
- In Excel files: pictures, comments saved in the file, colors that go by a rule (conditional formatting), the stripes of table styles,
  filters and groups. Below a sheet with pictures or charts the viewer says that they are missing
- In Word files: comments saved in the file, the lines and pages as they are printed, headers and footers, columns, and text that flows around a
  picture

There is no search and no zoom yet. A file behind a password cannot be opened.

## Files from strangers

A file can come from anybody, so the viewers take only what they show:

- Macros are never read, and so never run
- Nothing outside the file is fetched: a picture that the file only points to is not loaded
- A link opens only a web or mail address (`http`, `https`, `mailto`), in another tab, which gets no hold of your app
- What is in the file is put on the page as text, never as HTML
- A file that unpacks to much more than it says, or that is nested without end, is given up instead of filling the memory

Files of up to 100 MB are opened, and of up to 50 MB in a preview. Of a very large file the start is shown, with a line
that says so: 500,000 cells of a sheet, or 20,000 paragraphs and tables of a document.

## Loading and failures

While the file is read, the viewer says so, after a moment, so a quick file does not flash. When it cannot be shown, the
viewer says why; where another try can help there is a button for it. `onError` tells the app, and `error.kind` is one of
these:

| `kind`     | Why                             |
| ---------- | ------------------------------- |
| `missing`  | The address answered 404 or 410 |
| `network`  | The file could not be fetched   |
| `invalid`  | Of another kind, or damaged     |
| `password` | Protected by a password         |
| `old`      | A file of Office 97 to 2003     |
| `large`    | Larger than the viewer opens    |
| `unknown`  | Anything else                   |

## Words and language

The words and the names of days and months follow `UiProvider`. `locale` sets the language for one
viewer, and `words` replaces single words: `words={{ download: 'Save' }}`.

## On a server

The styles come with the viewers when a bundler builds the app. A page that hono/jsx draws on a server without a bundler
for CSS puts `<OfficeStyles />` on the page once. A page without a build links `@soroe/office/styles.css` after
`@soroe/ui/styles.css`.

## Props

### XlsxViewer

<!-- props: XlsxViewerProps -->

### DocxViewer

<!-- props: DocxViewerProps -->
