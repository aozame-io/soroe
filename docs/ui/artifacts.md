# Claude artifacts and pages without a build step

Soroe UI also runs in a single HTML file, with no bundler and nothing to install. The page loads the components and Preact
from a CDN. That is the kind of page Claude writes as an artifact: a report, a dashboard or a small tool that looks like the
rest of your app.

For an app of your own, [install the package](./install.md) instead. A bundler then takes only the components you use.

## The page

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Orders</title>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@soroe/ui@0.0.5/styles.css" />
    <script type="importmap">
      {
        "imports": {
          "preact": "https://cdn.jsdelivr.net/npm/preact@11.3.0/dist/preact.mjs",
          "preact/hooks": "https://cdn.jsdelivr.net/npm/preact@11.3.0/hooks/dist/hooks.mjs",
          "preact/jsx-runtime": "https://cdn.jsdelivr.net/npm/preact@11.3.0/jsx-runtime/dist/jsxRuntime.mjs",
          "@soroe/ui": "https://cdn.jsdelivr.net/npm/@soroe/ui@0.0.5/preact.server.js",
          "@soroe/icons": "https://cdn.jsdelivr.net/npm/@soroe/icons@0.0.5/preact.js"
        }
      }
    </script>
    <style>
      body {
        margin: 0;
        font: var(--soroe-text-m) / 1.45 var(--soroe-font);
        color: var(--soroe-text);
        background: var(--soroe-bg);
      }
      main {
        max-width: 720px;
        margin: 0 auto;
        padding: var(--soroe-space-xl);
      }
    </style>
  </head>
  <body>
    <main id="app"></main>
    <script type="module">
      import { h, render } from 'preact';
      import { useState } from 'preact/hooks';
      import { Button, Heading, Notice, Stack, UiProvider } from '@soroe/ui';
      import { CheckIcon } from '@soroe/icons';

      function App() {
        const [saved, setSaved] = useState(false);
        return h(
          Stack,
          null,
          h(Heading, { level: 1 }, 'Orders'),
          h(
            Stack,
            { row: true },
            h(Button, { tone: 'primary', onClick: () => setSaved(true) }, h(CheckIcon), ' Save'),
          ),
          saved ? h(Notice, { tone: 'success' }, 'Everything is saved.') : null,
        );
      }

      render(
        h(UiProvider, { locale: 'en-US', theme: 'system' }, h(App)),
        document.querySelector('#app'),
      );
    </script>
  </body>
</html>
```

What differs from an app with a bundler:

- **The stylesheet is yours to link.** `styles.css` has the styles of all components and the `--soroe-` variables. Without it the
  components look like plain HTML
- **Write the versions out.** `@soroe/ui@0.0.5`, not `@soroe/ui` or `@latest`: until 1.0, props can change between versions, and
  a page nobody builds again should keep working. The newest version is on [npm](https://www.npmjs.com/package/@soroe/ui).
  `@soroe/ui` and `@soroe/icons` have the same version numbers
- **`h()` instead of JSX.** JSX needs a build step. `h(Button, { tone: 'primary' }, 'Save')` is what
  `<Button tone="primary">Save</Button>` becomes. A component that takes a function as its child gets one the same way:
  `h(FormField, { label: 'Name' }, (control) => h(TextField, { ...control, name: 'name' }))`
- **All components come at once**, about 55 KB of script and 13 KB of styles over the network, and Preact with 5 KB more.
  Leave `@soroe/icons` out of the import map when the page draws no icons of its own

### The typeface

_Added after 0.0.5 ([what's new](../whats-new.md))._

Without more, the text is in the font of the device. The typeface of Soroe UI is one more stylesheet of the package, and the
fonts come from the same CDN. For Japanese text, add Noto Sans JP from Google Fonts: `--soroe-font` already names it.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@soroe/ui@VERSION/fonts.css" />
<link
  rel="stylesheet"
  href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400..700&display=swap"
/>
```

Write the version of the page in place of `VERSION`. 0.0.5 has no `fonts.css` yet.

Everything else is as in the rest of this guide: the same components, props, [themes](./theming.md) and
[languages](./languages.md). Listen to typing with `onInput`, as always in Preact.

## Claude artifacts

Claude can publish a page like the one above as an artifact. An artifact may load scripts, stylesheets and fonts from
`cdn.jsdelivr.net`, and fonts from Google Fonts, so the page needs no change. Three things are particular to artifacts:

- **The theme of the viewer.** The viewer writes `data-theme="light"` or `data-theme="dark"` on `<html>`, or nothing when
  the device decides. Give it to the provider: `theme: document.documentElement.dataset.theme ?? 'system'`
- **Nowhere to send a form.** Handle `onSubmit` in the page, with `event.preventDefault()`
- **No requests to other hosts.** Put the data the page shows into the page

### In a Claude Doc

A Claude Doc keeps its own look: its text and charts cannot take the components or the colors of Soroe UI. Write the text in the
Doc, build the part that moves (a table to sort, a form, a dashboard) as an artifact with Soroe UI, and show it in the Doc. The
link of the artifact goes alone in a paragraph, with `live=1`:

```md
[Orders this week](https://claude.ai/artifact/…?live=1)
```

The artifact then runs in the Doc, below the link. Safari, iPhones, iPads and exported files show only the link. Everyone who
reads the Doc needs access to the artifact, too.

### Tell Claude to use it

Claude does not know Soroe UI by itself. Put this into your request, your project instructions or a skill:

```md
Build this page with Soroe UI (@soroe/ui), in one HTML file without a build step.

- Start from the page in https://github.com/aozame-io/soroe/blob/main/docs/ui/artifacts.md: the same
  stylesheet links (styles and typeface) and import map, with exact versions, and Preact's `h()`
  instead of JSX.
- The components and their props, with a comment on each, are in
  https://cdn.jsdelivr.net/npm/@soroe/ui@0.0.5/preact.d.ts. Read it before using a component, and use
  no prop that is not in it.
- Use the components for everything they cover (layout with Stack, Grid and Card; Heading; Button;
  FormField with TextField, Select, Switch; DataTable; Tabs; Dialog; Notice; Stat; Badge) and write
  no CSS for them. For what is left, use the `--soroe-` variables: no colors or sizes of your own.
- One UiProvider around everything. Its theme is
  `document.documentElement.dataset.theme ?? 'system'`.
```

## What does not work this way

- **React.** The page above is for Preact, which is small and comes as plain files for the browser. Use React with a bundler
- **Offline.** The page needs the CDN each time it opens
- **Types.** Nothing checks the props you write. A wrong prop is ignored without an error
