# Images, fonts and assets

## Importing files

Images and other files imported from JavaScript are bundled by Bun, which gives you their URL:

```tsx file=src/components/Logo.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import logo from '../logo.svg';

function Logo() {
  return <img src={logo} alt="Acme" width={120} />;
}

const meta = { component: Logo } satisfies Meta<typeof Logo>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
```

```svg file=src/logo.svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 32"><rect width="120" height="32" rx="6" fill="#3d4fd6"/></svg>
```

```ts file=src/assets.d.ts
declare module '*.svg' {
  const url: string;
  export default url;
}
```

## Serving a folder

Files that should keep their path, such as fonts referenced from CSS or images used in HTML strings, go
in a static folder. A `public/` folder is used automatically; list others with `staticDirs`, the same
option as Storybook's:

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  staticDirs: ['static', { from: './brand', to: '/brand' }],
});
```

A plain entry is served from the root on the dev server and copied into the build, so
`static/fonts/inter.woff2` is `/fonts/inter.woff2`, and this stylesheet is `/fonts.css`:

```css file=static/fonts.css
@font-face {
  font-family: Inter;
  src: url('/fonts/inter.woff2') format('woff2');
}
```

A `{ from, to }` entry is mounted under `to`, so `brand/logo.svg` is `/brand/logo.svg`:

```svg file=brand/logo.svg project=main,favicon
<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="16" height="16" /></svg>
```

When two folders have the same file, the one listed first wins. A listed folder that does not exist
stops the build with an error.

## The browser tab's icon

A `favicon.svg` or `favicon.ico` in a folder served at the root, such as `public/`, is the icon of the catalog's
browser tab, as in Storybook. To use another image, name it with `favicon`: the address of a file in `staticDirs`, or a
`data:` or `https:` address.

```ts file=soroe.config.ts project=favicon
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  staticDirs: [{ from: './brand', to: '/brand' }],
  favicon: './brand/logo.svg',
});
```

An icon in `managerHead` replaces both. Without any of them the tab shows Soroe's icon, or the
[theme's](./theming.md) `brandImage` when that is about as wide as it is high.

Set the icon in one of these ways rather than from a script in `.soroe/manager.ts`: the icon is then part of the page
from the start. Safari looks for it only once, while the page loads.

## Adding tags to the canvas `<head>`

`previewHead` is inserted, as written, at the end of the canvas page's `<head>`, on the dev server and
in builds. Use it for font stylesheets, meta tags or scripts that must load before your components:

```ts file=soroe.config.ts project=head
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  previewHead: '<link rel="stylesheet" href="/fonts.css" />',
});
```

As in Storybook, each of `previewHead`, `previewBody` (the start of the canvas page's `<body>`) and
`managerHead` (the catalog UI's `<head>`) can be a function that gets the HTML so far:

```ts file=soroe.config.ts project=body
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  previewBody: (body) => `${body}<div id="portal-root"></div>`,
  managerHead: (head) => `${head}<link rel="stylesheet" href="/fonts.css" />`,
});
```
