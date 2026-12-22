# Styling and CSS

Stories render inside the canvas iframe, so they need the same global styles your application loads.

## Importing CSS

Import global stylesheets in the preview file. Component files can import their own CSS too; Bun
bundles it, and in static builds each story file's CSS is split out and loaded with it.

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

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

CSS Modules (`*.module.css`, `*.module.scss`) work: the default import is the map of class names.

## Sass

_Added after 0.0.2 ([what's new](../whats-new.md))._

`.scss` and `.sass` files are compiled with the project's own compiler, on the dev server and in
builds:

```sh
bun add -d sass          # or sass-embedded
```

`@use` finds partials, files in packages (`@use 'pkg/theme'`, also `~pkg/theme`) and the `paths` aliases
of `tsconfig.json`. A change to a partial updates the canvas without a reload.

## PostCSS

_Added after 0.0.2 ([what's new](../whats-new.md))._

A PostCSS config is used when the project has one, as in Storybook with Vite: `postcss.config.js` (or
`.mjs`, `.cjs`, `.ts`...), `.postcssrc` (JSON or YAML) or `postcss` in `package.json`, in the project folder
or above it up to the workspace root. `postcss` itself and the plugins come from the project.

```js nocheck
// postcss.config.mjs
export default {
  plugins: { '@tailwindcss/postcss': {} },
};
```

`plugins` may be an object, a list of plugins, or a list of names and `[name, options]` pairs as in
Next.js. `@import`s are inlined before the plugins run. Every CSS file then goes through PostCSS, which
is slower than Bun alone, so leave the config out when nothing needs it (Bun already handles nesting and `@import`).

## Tailwind CSS

Tailwind CSS works through PostCSS (`@tailwindcss/postcss` for v4, `tailwindcss` for v3) with the config you
already have. Without one, v4's official Bun plugin is the faster way:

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

```tsx file=.soroe/preview.tsx project=tailwind
import type { Preview } from '@soroe/soroe';

import '../src/app.css';

const preview: Preview = {};
export default preview;
```

```tsx file=src/components/Pill.stories.tsx project=tailwind
import type { Meta, StoryObj } from '@soroe/soroe';

function Pill({ label }: { label: string }) {
  return <span className="rounded-full bg-indigo-100 px-3 py-1 text-indigo-900">{label}</span>;
}

const meta = { component: Pill, args: { label: 'New' } } satisfies Meta<typeof Pill>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
```

- Classes used in components are generated as you write them, on the dev server and in builds.
- To switch `dark:` variants with an attribute or class instead of the OS setting, declare a
  `@custom-variant` (for example `@custom-variant dark (&:where([data-theme=dark], [data-theme=dark] *));`)
  and toggle it with the [themes addon](../essentials/themes.md).
- `bun-plugin-tailwind` 0.1.2 embeds its own Tailwind compiler (4.1), which is used instead of the
  `tailwindcss` version you installed. If a newer utility is missing, that is the likely reason.
  The PostCSS plugin uses the version you installed.

## Other preprocessors

Less and Stylus are not compiled out of the box, nor is `<style lang="scss">` in Vue and Svelte files.
Any Bun plugin that handles them can be added to `[serve.static] plugins`.

## Fonts and `<head>` content

To load web fonts or add tags to the canvas `<head>`, see [Images, fonts and assets](./images-and-assets.md).
