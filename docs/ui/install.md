# Install Soroe UI

_Added after 0.0.3 ([what's new](../whats-new.md))._

Soroe UI is a prerelease, so ask for the `alpha` version:

```sh
bun add @soroe/ui@alpha
```

npm, pnpm and Yarn work too: `npm install @soroe/ui@alpha`.

There is one entry per framework. Import only from yours:

- `@soroe/ui/react`: React 19 or later
- `@soroe/ui/preact`: Preact 11 or later
- `@soroe/ui/hono`: Hono 5 or later
- `@soroe/ui/styles.css`: the styles, the same for all

## Add the styles

Load the stylesheet once. The components do not set the text and the background of your page, so do that
beside it:

```css file=src/app.css
@import url('@soroe/ui/styles.css');

body {
  margin: 0;
  font: var(--soroe-text-m) / 1.45 var(--soroe-font);
  color: var(--soroe-text);
  background: var(--soroe-bg);
}
```

A bundler that lets you import CSS from code (Bun, Vite, Next.js) also takes
`import '@soroe/ui/styles.css'`.

All of it is in the cascade layer `soroe`. CSS outside of a layer wins over it, whatever its selector, so
you never need `!important` to change something.

## React

```tsx file=src/Hello.tsx live
import { Button, Notice, Stack } from '@soroe/ui/react';
import { useState } from 'react';

export default function Hello() {
  const [saved, setSaved] = useState(false);
  return (
    <Stack>
      <Stack row>
        <Button tone="primary" onClick={() => setSaved(true)}>
          Save
        </Button>
      </Stack>
      {saved ? <Notice tone="success">Everything is saved.</Notice> : null}
    </Stack>
  );
}
```

### Next.js and server components

The React entry says `'use client'`, so a server component can render these components directly. As
always, functions cannot go from a server component to a client one. That includes `onClick`, and the function that
`FormField` and `Tooltip` take as their child: put those in a file of your own that starts with
`'use client'`.

Import the stylesheet in the root layout, `app/layout.tsx`.

## Preact

The same components and props, from another entry:

```tsx nocheck
import { Button, Notice, Stack } from '@soroe/ui/preact';
import { useState } from 'preact/hooks';

export function Hello() {
  const [saved, setSaved] = useState(false);
  return (
    <Stack>
      <Button tone="primary" onClick={() => setSaved(true)}>
        Save
      </Button>
      {saved ? <Notice tone="success">Everything is saved.</Notice> : null}
    </Stack>
  );
}
```

`preact/compat` is not needed. Listen to typing with `onInput`: in Preact, `onChange` waits until the
user leaves the field.

## hono/jsx

On the server, Hono turns the components into HTML. The class names are fixed, so the page only needs the
stylesheet:

```tsx nocheck
/** @jsxImportSource hono/jsx */
import { Button, Dialog, DialogActions, Heading } from '@soroe/ui/hono';
import { Hono } from 'hono';

const app = new Hono();

app.get('/styles.css', () => {
  return new Response(Bun.file(Bun.fileURLToPath(import.meta.resolve('@soroe/ui/styles.css'))));
});

app.get('/', (c) =>
  c.html(
    <html lang="en">
      <head>
        <title>Report</title>
        <link rel="stylesheet" href="/styles.css" />
      </head>
      <body>
        <Heading level={1}>Report</Heading>
        <Button opens="delete">Delete…</Button>
        <Dialog id="delete" title="Delete the report?">
          <form method="post" action="/delete">
            <DialogActions>
              <Button closes="delete">Cancel</Button>
              <Button type="submit" tone="danger">
                Delete
              </Button>
            </DialogActions>
          </form>
        </Dialog>
      </body>
    </html>,
  ),
);

export default app;
```

This page has no client JavaScript, and the dialog still opens and closes: the browser does it. The same
goes for `Disclosure`, `Accordion`, links and plain form controls. Components with state, such as `ComboBox` and
`Calendar`, need `hono/jsx/dom` in the browser.

Two things differ from the other frameworks:

- `hydrateRoot` of hono/jsx draws again what the server sent. A dialog that was opened, or text that was typed,
  before that is lost. Keep the interactive parts small, each with a root of its own
- The server does not write the `value` of a `Select` into the HTML. Put `selected` on the `<option>` instead

## Browsers

Buttons that open a dialog use the browser's `command` and `commandfor` attributes. All major browsers
have them since:

- Chrome and Edge 135 (April 2025)
- Firefox 144 (October 2025)
- Safari 26.2 (December 2025)

For older ones, load a polyfill of invoker commands before your app, or open the dialog yourself with
`showModal()`.

The automatic tests run in Chrome only.

## Check that it works

Render a `Button`. If it looks like a button of your browser, the stylesheet is missing. If the page
stays white in the dark theme, the `body` rule is.
