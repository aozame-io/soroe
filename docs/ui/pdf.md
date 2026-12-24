# PDF viewer

`@soroe/pdf` shows a PDF in the look of Soroe UI: pages to scroll, turn and zoom, text to select, copy and
search, small pictures of the pages, and a button that saves the file. It is a package of its own, so an app without PDFs carries none of it.

> `@soroe/pdf` is not on npm yet. It comes with the first version after its name is registered; until then it is
> in the repository, in `packages/pdf`.

```sh
bun add @soroe/pdf @soroe/ui pdfjs-dist
```

```tsx file=src/Report.tsx
import { PdfViewer } from '@soroe/pdf/react';

export default function Report() {
  return <PdfViewer src="/files/report.pdf" label="Quarterly report" download />;
}
```

The files are read by [pdf.js](https://mozilla.github.io/pdf.js/) (`pdfjs-dist`, Apache-2.0). It is not inside
`@soroe/pdf`: you install it beside it and update it when you like. It is loaded when the first viewer appears,
not with the app.

The [catalog](https://aozame-io.github.io/soroe/demo/ui/) shows the viewer with a short file, a Japanese one and
one of 500 pages.

## The file

`src` is the address of the file, or its bytes (`Uint8Array`, `ArrayBuffer` or `Blob`), for a file that the user
picked or that the app fetched itself. Keep the same object while the file is the same: a new one opens the file
again. Two things may be made anew every time the app draws: a `URL` with the same address, and a `Uint8Array`
over the same memory.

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

The viewer is 640 pixels high unless `className` gives it another height.

## Japanese files, and large ones

Two things of pdf.js are files that your app serves. Without them the viewer still works for most files in Latin
script.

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

- `assets`: Japanese, Chinese and Korean text needs `cmaps/`. A file that does not carry its fonts needs
  `standard_fonts/`. Some scanned pages need `wasm/`, and some colors `iccs/`.
- `worker`: with it, a file is read on another thread and the page stays quick meanwhile. Without it, a large
  file holds the page up for a moment while it opens.

Copy them again when you update `pdfjs-dist`: the worker has to be of the same version. `worker` sets pdf.js's
`GlobalWorkerOptions.workerSrc`, of which a page has one: if your app uses pdf.js itself as well, both use that
worker.

## Long files

Every page has its place from the start, so the scroll bar is right at once. Only the pages in sight are
painted, with one more above and below, and pages far away are let go. A file of a thousand pages holds as many
canvases as one of five.

The page number in the bar is that of the page that fills most of the viewer. `page` goes to a page, and
`onPageChange` tells where the reader is.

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

Until a page is read, its place has the size of the first page. A very large page is painted with fewer pixels,
so that a phone can still hold it.

## Zoom

`zoom` is `width` (the pages fill the width; the start), `page` (a whole page is in sight) or a scale, where `1`
is 100%. The scale goes from 25% to 500%. Both fits go by the first page, so the scale does not jump while a file
with pages of several sizes is read.

The place you are reading stays at the top when the scale changes, and when the viewer gets wider or narrower.

| With                                         | What happens                                                  |
| -------------------------------------------- | ------------------------------------------------------------- |
| The buttons and the list                     | One step, or the chosen scale or fit                          |
| `+` and `-` on the pages                     | One step                                                      |
| Ctrl and the wheel, or a pinch on a trackpad | Zooms little by little; what is under the pointer stays there |
| Two fingers on a touch screen                | Zooms by as much as the fingers move apart or together        |

`Ctrl` with `+` stays the browser's own zoom. Two fingers on the pages zoom the pages only, and what is between
the fingers stays between them; outside the pages they zoom the screen as always. `onZoomChange` tells the app
what the reader chose.

## Text, keyboard and screen readers

The text of a page lies over its picture, so it can be selected, copied and read by a screen reader. A scanned
page without text is a picture only.

Tab goes through the buttons and fields of the bar, which is a named group. The pages are one more stop for Tab
and scroll with the arrow keys, Page Up, Page Down, Home and End. `label` is the name of the viewer, and
each page is named ("Page 3").

## Search

The magnifying glass in the bar opens a row that searches the whole file, also the pages that are not painted.
Inside the viewer, Ctrl+F and ⌘F open it too, since the browser's own search finds only the pages in sight. With
the row open, the same keys reach the browser's search.

- The row says how many places were found and which one you are at ("3 of 12"). Every place on the painted pages
  is colored, and the one you are at in a stronger color.
- Enter goes to the next place and Shift+Enter to the one before; after the last comes the first. Escape closes
  the row.
- Capital and small letters are the same, and so are full-width and half-width letters and digits (`ＡＢＣ` finds
  `abc`). The end of a line counts as a space. Inside Japanese, Chinese or Korean it counts as nothing, so a
  word that goes on in the next line is found.
- A scanned page without text has nothing to find.

`search={false}` takes the search away.

## Small pictures of the pages

The first button of the bar shows a column with a small picture of every page. A press goes to the page, and the
page you are on is marked. `thumbnails="open"` shows the column from the start, and `thumbnails={false}` takes
the button away.

Like the pages, only the pictures in the column are painted. With the keyboard, Tab stops once in the column, on
the page you are on; the arrow keys, Page Up, Page Down, Home and End go through it, and Enter goes to the page.

The column takes 120 pixels of the width, so on a phone it is best opened for a moment and closed again.

## Links

Links in a file work. One that leads to a page of the file goes there. One that leads to a web or mail address
(`http`, `https`, `mailto`) opens in another tab, which gets no hold of your app and is not told where the
reader came from.

Any other kind of address (`javascript:`, `data:`, `file:` and the rest) is not a link, and neither is a link
that would run an action of the file. `links={false}` leaves all links out.

A screen reader reads a link by where it leads ("Go to page 3", or the address): the words under it are in the
text of the page.

## Comments

With `comments`, people can comment on words, on a place and on a whole page. The app keeps the comments. In a
newer file the words are looked for again, and a comment whose words are gone stays in the list, which says so.
[Comments on files](./components/comments.md) has the code. Their words come from the `words` of `UiProvider`, not
from `locale`. The comments are kept beside the file: notes that are saved inside a PDF are not read or written.

## Saving the file

`download` adds a button that saves the file as it was read. A text is the name of the saved file; with `true`
the name comes from the address.

## Loading and failures

While the file is read, the viewer says so, after a moment, so a quick file does not flash. When the file cannot
be opened, the viewer says why, with a button to try again. `onLoad` and `onError` tell the app; `error.kind` is
one of these:

| `kind`     | Why                                                     |
| ---------- | ------------------------------------------------------- |
| `missing`  | The address answered 404 or 410                         |
| `network`  | The file could not be fetched                           |
| `invalid`  | Not a PDF, or damaged                                   |
| `password` | Protected, and `password` is missing or wrong           |
| `engine`   | pdf.js could not be loaded (is `pdfjs-dist` installed?) |
| `unknown`  | Anything else                                           |

A page that cannot be painted says so in its place, with a button that tries that page once more, and the other
pages stay.

## Nothing in a PDF runs

Scripts inside a file are never executed: the parts of pdf.js that run them are not loaded. Forms cannot be
filled in. Of a link, the viewer reads only where it is and where it leads, and it follows only the kinds of
address named under [Links](#links). A PDF from a stranger is shown as pictures, text and those links, nothing
more.

## Words and language

The words follow `UiProvider`: English, Japanese or Chinese. `locale` sets the language for one viewer, and
`words` replaces single words: `words={{ download: 'Save' }}`.

## On a server

The styles come with the viewer when a bundler builds the app. A page that hono/jsx draws on a server without a
bundler for CSS puts `<PdfStyles />` on the page once. A page without a build links `@soroe/pdf/styles.css` after
`@soroe/ui/styles.css`.

## Not here yet

Forms, notes that are saved inside the file, the outline of a file (its bookmarks) and printing. A file behind a password opens when the app
passes `password`; the viewer does not ask for it.

## Props

<!-- props: PdfViewerProps -->
