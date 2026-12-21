# Styling and CSS

Stories render inside the canvas iframe, so they need the same global styles your application loads.

## Importing CSS

Import global stylesheets in the preview file. Component files can import their own CSS too; Bun
bundles it, and in static builds each story file's CSS is split out and loaded with it.

```tsx file=.web-catalog/preview.tsx
import type { Preview } from 'web-catalog';

import '../src/global.css';

const preview: Preview = {};
export default preview;
```

```css file=src/global.css
:root {
  font-family: system-ui, sans-serif;
  color: #1d2330;
}
```

CSS Modules (`*.module.css`) work: the default import is the map of class names.

## Tailwind CSS

Tailwind CSS v4 works with its official Bun plugin, configured as in any Bun project:

```sh
bun add -d tailwindcss bun-plugin-tailwind
```

```toml file=bunfig.toml project=tailwind
[serve.static]
plugins = ["bun-plugin-tailwind"]
```

```css file=src/app.css project=tailwind
@import 'tailwindcss';
```

```tsx file=.web-catalog/preview.tsx project=tailwind
import type { Preview } from 'web-catalog';

import '../src/app.css';

const preview: Preview = {};
export default preview;
```

```tsx file=src/components/Pill.stories.tsx project=tailwind
import type { Meta, StoryObj } from 'web-catalog';

function Pill({ label }: { label: string }) {
  return <span className="rounded-full bg-indigo-100 px-3 py-1 text-indigo-900">{label}</span>;
}

const meta = { component: Pill, args: { label: 'New' } } satisfies Meta<typeof Pill>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
```

- Classes used in stories and MDX are generated as you write them, on the dev server and in builds.
- To switch `dark:` variants with an attribute or class instead of the OS setting, declare a
  `@custom-variant` (for example `@custom-variant dark (&:where([data-theme=dark], [data-theme=dark] *));`)
  and toggle it with the [themes addon](../essentials/themes.md).
- `bun-plugin-tailwind` 0.1.2 embeds its own Tailwind compiler (4.1), which is used instead of the
  `tailwindcss` version you installed. If a newer utility is missing, that is the likely reason.
- Tailwind CSS v3 and other PostCSS setups are not supported.

## Other preprocessors

Sass, Less and Stylus are not compiled out of the box. Any Bun plugin that handles them can be added
to `[serve.static] plugins`.

## Fonts and `<head>` content

To load web fonts or add tags to the canvas `<head>`, see [Images, fonts and assets](./images-and-assets.md).
