# Images, fonts and assets

## Importing files

Images and other files imported from JavaScript are bundled by Bun, which gives you their URL:

```tsx file=src/components/Logo.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';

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
in a static folder. A `public/` folder is used automatically; choose another with `staticDir`:

```ts file=web-catalog.config.ts
import { defineConfig } from 'web-catalog';

export default defineConfig({ staticDir: 'static' });
```

Its files are served from the root on the dev server and copied into the build, so
`static/fonts/inter.woff2` is `/fonts/inter.woff2`, and this stylesheet is `/fonts.css`:

```css file=static/fonts.css
@font-face {
  font-family: Inter;
  src: url('/fonts/inter.woff2') format('woff2');
}
```

**Not yet supported:** several static folders, or mounting one under a path (`staticDirs` with
`{ from, to }`).

## Adding tags to the canvas `<head>`

`previewHead` is inserted, as written, at the end of the canvas page's `<head>`, on the dev server and
in builds. Use it for font stylesheets, meta tags or scripts that must load before your components:

```ts file=web-catalog.config.ts project=head
import { defineConfig } from 'web-catalog';

export default defineConfig({
  previewHead: '<link rel="stylesheet" href="/fonts.css" />',
});
```

**Not yet supported:** `previewBody` and `managerHead`.
