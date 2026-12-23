# Install Soroe UI

Soroe UI is a prerelease, so ask for the `alpha` version:

```sh
bun add @soroe/ui@alpha
```

npm, pnpm and Yarn work too: `npm install @soroe/ui@alpha`.

There is one entry per framework. Import only from yours:

- `@soroe/ui/react`: React 19 or later
- `@soroe/ui/preact`: Preact 11 or later
- `@soroe/ui/hono`: Hono 5 or later

## Set up your app

Put `UiProvider` around your app once, inside `<body>`:

```tsx file=src/main.tsx
import { UiProvider } from '@soroe/ui/react';
import { createRoot } from 'react-dom/client';

import './app.css';
import Hello from './Hello';

createRoot(document.querySelector('#root')!).render(
  <UiProvider locale="en-US">
    <Hello />
  </UiProvider>,
);
```

It takes the [language and the country](./languages.md) of your app, and its [theme](./theming.md#light-and-dark). Without them, the
components speak English and are light.

The styles come with the components: your bundler adds those of the components you use, and no others. When Hono draws the page on a
server, `UiProvider` writes them into the page.

<!-- props: UiProvider -->

For the page itself there is [`AppLayout`](./components/layout.md#the-page-around-an-app), with a bar on top and the pages at the side. It sets the
text and the background too. Without it, do that in your own CSS:

```css file=src/app.css
body {
  margin: 0;
  font: var(--soroe-text-m) / 1.45 var(--soroe-font);
  color: var(--soroe-text);
  background: var(--soroe-bg);
}
```

The styles of the components are in the cascade layer `soroe`. CSS outside of a layer wins over it, whatever its selector, so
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

The React components say `'use client'`, so a server component can render these components directly. As
always, functions cannot go from a server component to a client one. That includes `onClick`, and the function that
`FormField` and `Tooltip` take as their child: put those in a file of your own that starts with
`'use client'`.

So `UiProvider` gets a file of its own, `app/providers.tsx`. With `navigate`, the links in the components change the page without
loading it anew:

```tsx nocheck
'use client';

import { Toasts, UiProvider } from '@soroe/ui/react';
import { useRouter } from 'next/navigation';

export function Providers({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  return (
    <UiProvider navigate={router.push}>
      <Toasts>{children}</Toasts>
    </UiProvider>
  );
}
```

The root layout, `app/layout.tsx`, is the place for it:

```tsx nocheck
import './app.css';
import { Providers } from './providers';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
```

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

On the server, Hono turns the components into HTML, and `UiProvider` adds their styles:

```tsx nocheck
/** @jsxImportSource hono/jsx */
import { Button, Dialog, DialogActions, Heading, UiProvider } from '@soroe/ui/hono';
import { Hono } from 'hono';

const app = new Hono();

app.get('/', (c) =>
  c.html(
    <html lang="en">
      <head>
        <title>Report</title>
      </head>
      <body>
        <UiProvider>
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
        </UiProvider>
      </body>
    </html>,
  ),
);

export default app;
```

With a strict Content-Security-Policy, give it the nonce of your `style-src`: `<UiProvider nonce={nonce}>`.

This page has no client JavaScript, and the dialog still opens and closes: the browser does it. The same
goes for `Disclosure`, `Accordion`, links and plain form controls. Components with state, such as `ComboBox`,
`Calendar` and `DatePicker`, need `hono/jsx/dom` in the browser.

Two things differ from the other frameworks:

- `hydrateRoot` of hono/jsx draws again what the server sent. A dialog that was opened, or text that was typed,
  before that is lost. Keep the interactive parts small, each with a root of its own
- The server does not write the `value` of a `Select` into the HTML. Put `selected` on the `<option>` instead
- `defaultValue` and `defaultChecked` do nothing in hono/jsx, on the server and in the browser: the field starts empty
  or unchecked. Use `value` and `checked`

## Pages without a bundler

React or Preact drawn only on a server, with no bundler for the browser, has nothing that brings the styles. Link
`@soroe/ui/styles.css` there, which has all of them in one file. Do not link it anywhere else, or the page loads the styles twice.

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

Render a `Button`. If it looks like a button of your browser, the styles are missing: with Hono, look for
`UiProvider`; otherwise, whether your bundler takes the CSS that a package imports. If the page stays white in the dark theme, the `body` rule is.
