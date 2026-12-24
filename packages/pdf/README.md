# @soroe/pdf

A PDF viewer in the look of [Soroe UI](https://github.com/aozame-io/soroe/tree/main/packages/ui), for
React, Preact and hono/jsx: pages to scroll, turn and zoom, text to select and copy, and a button that
saves the file.

This is an early version: names and props can still change.

```sh
bun add @soroe/pdf @soroe/ui pdfjs-dist   # or npm i, pnpm add, yarn add
```

```tsx
import { PdfViewer } from '@soroe/pdf/react';

export function Report() {
  return <PdfViewer src="/files/report.pdf" label="Quarterly report" download />;
}
```

| Framework        | Import from         |
| ---------------- | ------------------- |
| React 19         | `@soroe/pdf/react`  |
| Preact 11        | `@soroe/pdf/preact` |
| hono/jsx, hono 5 | `@soroe/pdf/hono`   |

- **pdf.js reads the files.** [pdf.js](https://mozilla.github.io/pdf.js/) (`pdfjs-dist`, Apache-2.0) is
  not inside this package: you install it beside it and update it when you like. It is loaded when
  the first viewer appears, not with the app.
- **Long files stay light.** Every page has its place from the start, and only the pages in sight
  are painted. A file of a thousand pages holds as many canvases as one of five.
- **Text is text.** It can be selected, copied and read by a screen reader. The bar works with the
  keyboard, the pages scroll with it, and `+` and `-` zoom.
- **Comments.** With `comments`, people comment on words, places and pages. The app keeps them, and in
  a newer file they are found again.
- **Nothing in a PDF runs.** Scripts inside a file are never executed, and forms cannot be filled in.
- **In the colors of Soroe UI.** The bar and the messages come from the tokens of `@soroe/ui`, in the
  light and the dark theme, in English, Japanese or Chinese as `UiProvider` says. The pages stay as
  the PDF paints them.

## Japanese files, and large ones

Two things of pdf.js are files that your app serves. Without them the viewer still works for most
files in Latin script.

```sh
mkdir -p public/pdfjs
cp -r node_modules/pdfjs-dist/{cmaps,standard_fonts,wasm,iccs} public/pdfjs/
cp node_modules/pdfjs-dist/build/pdf.worker.min.mjs public/pdfjs/
```

```tsx
<PdfViewer
  src="/files/report.pdf"
  label="四半期レポート"
  assets="/pdfjs/"
  worker="/pdfjs/pdf.worker.min.mjs"
/>
```

- `assets`: Japanese, Chinese and Korean text needs `cmaps/`; a file that does not carry its fonts
  needs `standard_fonts/`; some scanned pages need `wasm/`.
- `worker`: with it, a file is read on another thread and the page stays quick meanwhile. Without it,
  a large file holds the page up for a moment while it opens.

The styles come with the viewer when a bundler builds the app. A page that hono/jsx draws on a
server without a bundler for CSS puts `<PdfStyles />` on the page once; a page without a build at all
links `@soroe/pdf/styles.css` after `@soroe/ui/styles.css`.

The guide is at <https://aozame-io.github.io/soroe/ui/pdf>.

## What is not here

Forms, notes, the outline of a file (its bookmarks) and printing.
A file behind a password opens when the app passes `password`; the viewer does not ask for it.

## Licence

MIT. The CSS of the text layer follows that of [PDF.js](https://github.com/mozilla/pdf.js) (Apache License 2.0,
Copyright Mozilla Foundation).
