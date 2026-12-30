# Astro

`.astro` components cannot run in a browser, so Soroe renders them on the server with Astro's
Container API and places the HTML on the canvas. Framework components used as islands (React, Preact
or Vue) get ordinary stories with the matching renderer.

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';
import { astro } from '@soroe/soroe/astro';

export default defineConfig({ ...astro({ islands: 'react', root: import.meta.dirname }) });
```

```toml file=bunfig.toml
[serve.static]
plugins = ["@soroe/soroe/astro/plugin"]
```

Install `astro` and `@astrojs/compiler` in the project (Astro 7 no longer brings the compiler;
`soroe init` adds it to `devDependencies` when it is missing). Declare `.astro` imports for TypeScript:

```ts file=src/env.d.ts
declare module '*.astro' {
  const component: { readonly name: string };
  export default component;
}
```

```astro file=src/components/Callout.astro
---
type Props = { title: string; tone?: 'info' | 'warning' };
const { title, tone = 'info' } = Astro.props;
---
<aside class={`callout ${tone}`} role="note">
  <p><strong>{title}</strong></p>
  <slot>Nothing to say.</slot>
</aside>
```

Args become props. The `slots` arg maps slot names to HTML:

```ts file=src/components/Callout.stories.ts
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';

import Callout from './Callout.astro';

const meta = {
  component: Callout,
  args: { title: 'Heads up', tone: 'info', slots: { default: '<p>Maintenance on Friday.</p>' } },
  argTypes: { tone: { control: 'inline-radio', options: ['info', 'warning'] } },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Info: Story = {
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement).toHaveTextContent('Maintenance on Friday.'));
  },
};

export const Warning: Story = { args: { tone: 'warning', title: 'Careful' } };
```

Changing a control re-renders on the server, and saving an `.astro` file (or one it uses) updates
the story. After a save of another module that a frontmatter imports, reload the page. A static
build pre-renders the first args of each story into `astro/`. `import.meta.env.PUBLIC_*` values are
read from `.env`.

## What is read from the site

- **Styles.** `<style lang="scss">` (Sass, Less, Stylus), `define:vars` and `is:global` work as in
  Astro. A stylesheet that a frontmatter imports (`import '../styles/global.css'`) is loaded with
  the story.
- **The `vite` part of `astro.config`.** Its plugins (Tailwind's `@tailwindcss/vite`), `define`,
  `resolve.alias` and `css` options apply to the catalog. The rest of the config (integrations,
  `i18n`, adapters) is not read.
- **Islands inside an `.astro` file.** React, Preact, Vue and Svelte components are drawn by the
  integration the project has installed (`@astrojs/react`, `@astrojs/vue`, `@astrojs/svelte`).
- **Astro's modules.** `astro:assets` (with `<Image>` rendered as a plain `<img>`),
  `astro:components`, `astro:transitions`, `astro:prefetch` and `astro:middleware`.

## Limitations

- Scripts inside `.astro` files and island hydration (`client:*`) do not run: islands show their
  server HTML only. Write stories for the island components themselves to test their behavior.
- Modules that need the whole site, such as `astro:content` and `astro:i18n`, are not available: the
  story fails with a message that names the module. Pass what they give as props, or
  [mock the module](../../writing-stories/mocking-data-and-modules/mocking-modules.md) that reads it.
- Image imports in the frontmatter are not supported; use files from `public/`.
- In a static build, controls cannot re-render `.astro` stories (there is no server).
