# @soroe/diagram

An editor for diagrams in the look of [Soroe UI](https://github.com/aozame-io/soroe/tree/main/packages/ui), for
React, Preact and hono/jsx: shapes that are joined by lines, on one page or several, with a file format of its own and `.drawio` files.

This is an early version: names and props can still change.

```sh
bun add @soroe/diagram @soroe/ui   # or npm i, pnpm add, yarn add
```

```tsx
import { DiagramEditor, readDiagram, writeDiagram } from '@soroe/diagram/react';

const drawing = await readDiagram(await (await fetch('/plan.soroe')).blob());

export function Plan() {
  return (
    <DiagramEditor
      label="Sign-in flow"
      defaultDiagram={drawing}
      onSave={(diagram) => fetch('/plan.soroe', { method: 'PUT', body: writeDiagram(diagram) })}
    />
  );
}
```

| Framework        | Import from             |
| ---------------- | ----------------------- |
| React 19         | `@soroe/diagram/react`  |
| Preact 11        | `@soroe/diagram/preact` |
| hono/jsx, hono 5 | `@soroe/diagram/hono`   |

- **A form of its own for files.** `.soroe` is JSON with one line for each shape, so a review shows what was changed.
- **`.drawio` files in and out.** They can be opened here and in the programs that write them. What a file holds that
  this editor does not know stays in it when it is saved.
- **Lines follow.** A line that ends at a shape moves with it and finds its way around the two shapes.
- **By mouse, finger and keyboard.** Every shape can be reached, moved, joined and written on with the keyboard.
- **Pictures.** `drawSvg` makes an SVG of a page, also on a server, and `drawPng` a PNG in a browser. Both can carry
  the drawing, to be edited again. The editor also prints, or saves a PDF.
- **In the colors of Soroe UI.** The panels come from the tokens of `@soroe/ui`, in the light and the dark theme, in
  English, Japanese or Chinese as `UiProvider` says. The drawing keeps the colors of its file.

The styles come with the editor when a bundler builds the app. A page that hono/jsx draws on a server without a
bundler for CSS puts `<DiagramStyles />` on the page once; a page without a build at all links
`@soroe/diagram/styles.css` after `@soroe/ui/styles.css`.

The guide is at <https://aozame-io.github.io/soroe/ui/diagram>.

## Licence

MIT. The package contains no code, shapes or icons of diagrams.net (draw.io), and is not connected with it. The names
are used only to say which files can be opened.
