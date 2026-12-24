# Compose screens

_In the current source, not on npm yet._

The compose addon puts a screen together from the stories you already have: add them from a list, drag them into
place, change their props. The screen is saved as a file, and that file is a story of the catalog.

![A screen made of three cards and a list, with the Compose panel below it](../images/compose-screens.png)

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: ['@soroe/addon-compose'],
});
```

It works in catalogs drawn with React, Preact or hono/jsx.

## Start a screen

Put a `*.screen.json` file in `src/`, with `{}` in it. It shows up in the sidebar as a story called **Screen**, titled
after its place like a story file (`src/pages/weekly.screen.json` is pages/weekly), or as its `title` says. Open the
story and its **Compose** panel:

- **Parts** lists the layouts (Column, Row, Grid, Heading, Text) and every story of the sidebar. Click one to add it:
  it goes into the selected part if that holds parts, and after it if not. Or drag it to the canvas, where a line
  shows the place.
- On the canvas, a click selects a part, and a part can be dragged to another place.
- **On the screen** lists the parts as they are nested. Drag one to a place between the others, or onto a part that
  holds parts. The buttons move the selected one up, down, out of the part around it, or into the one before it, and
  delete it.
- **Props** has a field for each prop of the selected part that has a control. **Reset** gives a prop the value of
  the story back.
- **Code** shows the screen as JSX, to copy into a page of your app.

Every button works with the keyboard. On a part of the list, the up and down arrow keys move it, and `Delete` removes
it.

While the Compose panel is open, clicks on the canvas select parts instead of pressing them. Open another panel,
and the screen behaves like any other story.

Layouts are columns, rows and grids: there is no free placement by coordinates, because a screen placed that way
breaks on the next smaller window. The viewport tool shows how a screen wraps.

## What a part is

A part is one story, drawn as its story file says: its args, its decorators, its loaders, its `beforeEach` and the
requests it mocks with `parameters.msw`. The screen keeps only the props you changed, so a part follows its story
when that changes. Two things of a story are left out: its play function, and the decorators of the preview file,
which wrap the whole screen once.

A story with a `render` function of its own is a fixed picture: it can be placed, but it has no props to change.

A part holds other parts when its component takes `children` that are not text. Where the catalog cannot tell
(no types, or children under another name), say so in the story:

```tsx file=src/components/Card.stories.tsx project=card
import type { Meta, StoryObj } from '@soroe/soroe';

import { Card } from './Card';

const meta = {
  component: Card,
  args: { title: 'Orders' },
  parameters: { compose: { container: true } },
} satisfies Meta<typeof Card>;

export default meta;

export const Default: StoryObj<typeof meta> = {};
```

```tsx file=src/components/Card.tsx project=card
import type { ReactNode } from 'react';

export function Card({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <section>
      <h3>{title}</h3>
      {children}
    </section>
  );
}
```

`container: false` does the opposite. The parts are passed as `children`.

## The file

```json
{
  "title": "Pages/Weekly",
  "root": {
    "layout": "column",
    "props": { "padding": 24 },
    "children": [
      { "layout": "heading", "props": { "text": "This week" } },
      {
        "layout": "grid",
        "children": [
          { "story": "components-statcard--up" },
          { "story": "components-statcard--down", "props": { "label": "Orders" } }
        ]
      }
    ]
  }
}
```

| Key        | Meaning                                                                       |
| ---------- | ----------------------------------------------------------------------------- |
| `title`    | Where the screen is in the sidebar. Without it, the place of the file decides |
| `root`     | The outermost part. Without it, an empty column                               |
| `story`    | The id of a story: the part after `/story/` in its address                    |
| `layout`   | Instead of `story`: `column`, `row`, `grid`, `heading` or `text`              |
| `props`    | What differs from the args of the story, or from the defaults of the layout   |
| `children` | The parts inside, for a layout or a story that holds parts                    |

| Layout    | Props (defaults)                                                                         |
| --------- | ---------------------------------------------------------------------------------------- |
| `column`  | `gap` (16), `padding` (0), `align` (`stretch`)                                           |
| `row`     | `gap` (16), `align` (`center`), `justify` (`start`). It wraps                            |
| `grid`    | `columns` (3), `gap` (16), `minWidth` (200): fewer columns where they would get narrower |
| `heading` | `text`, `level` (2)                                                                      |
| `text`    | `text`                                                                                   |

The file can be written by hand, or by an AI agent, as well as with the panel. What is saved reads back as the
same parts with the same props in the same order. A story that does not exist any more says so in its place, and
a file that is wrong is reported with its name when the catalog starts.

The files are looked for in `src/**/*.screen.json`. `screenGlob` changes that:

```ts file=soroe.config.ts project=glob
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: [{ name: '@soroe/addon-compose', options: { screenGlob: 'screens/**/*.screen.json' } }],
});
```

## Save

**Save** writes the screen to its file; the panel says **Not saved yet** until then. **Save as a new screen** takes
a name such as `Pages/Weekly` and writes `weekly.screen.json` next to the file that is open. It never replaces a
file.

Only the dev server writes files. In a built catalog the panel still puts screens together, and **Copy the screen
file** gives you the JSON to save yourself.

## Steps back

**Undo** and **Redo** (`Ctrl+Z`, with `Shift` to redo) walk through every change, back
to the screen as it was opened. Each screen keeps its steps while the catalog stays open, also while you look at
other stories. When the file changes under the panel (a `git pull`, an edit by hand), the panel shows the file,
and your screen from before is one step back.

## Tests

A screen is a story, so `soroe test`, the visual tests and the accessibility checks cover it like the others. It
has the tag `screen`, and is left out of the docs pages and of the components that AI agents are told about.
