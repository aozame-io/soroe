# @soroe/office

Viewers for Excel and Word files in the look of
[Soroe UI](https://github.com/aozame-io/soroe/tree/main/packages/ui), for React, Preact and hono/jsx: to
read what is in a file, inside the page.

This is an early version: names and props can still change.

```sh
bun add @soroe/office @soroe/ui   # or npm i, pnpm add, yarn add
```

```tsx
import { DocxViewer, XlsxViewer } from '@soroe/office/react';

export function Files() {
  return (
    <>
      <XlsxViewer src="/files/sales.xlsx" label="Sales by shop" download />
      <DocxViewer src="/files/report.docx" label="Report" download />
    </>
  );
}
```

| Framework        | Import from            |
| ---------------- | ---------------------- |
| React 19         | `@soroe/office/react`  |
| Preact 11        | `@soroe/office/preact` |
| hono/jsx, hono 5 | `@soroe/office/hono`   |

- **It reads the files itself**, in the browser, without another library. Nothing is sent to a server.
- **To read, not to print.** Values, dates, colors, lines and merged cells of a sheet; headings, lists,
  tables, pictures and notes of a document. Charts, headers and footers and the exact pages are not shown.
- **Nothing in a file runs.** Macros are not read, nothing outside the file is fetched, and a file that
  would unpack to fill the memory is given up.
- **In a preview of files**: `xlsxFiles` and `docxFiles` go into the `viewers` of `FilePreview` of `@soroe/ui`.

The styles come with the viewers when a bundler builds the app. A page that hono/jsx draws on a server
without a bundler for CSS puts `<OfficeStyles />` on the page once; a page without a build at all links
`@soroe/office/styles.css` after `@soroe/ui/styles.css`.

The guide, with all that is not shown, is at <https://aozame-io.github.io/soroe/ui/office>.

## Licence

MIT
