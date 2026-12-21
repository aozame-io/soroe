# MDX

MDX files mix Markdown with components. Use them to write a component page by hand, or standalone
pages such as an introduction or usage guidelines. Nothing to install: web-catalog compiles MDX
with `satteri`, a compiler written in Rust that comes with it (as an optional dependency, loaded
only when the project has `.mdx` files).

`@mdx-js/mdx` is used instead when satteri could not be installed on your platform, or when
[remark / rehype plugins](#remark-and-rehype-plugins) are configured. Both render the same pages;
satteri is much faster (measured on 4 cores, Bun 1.5.0):

|                                     | `@mdx-js/mdx` 3.1.1         | `satteri` 0.11.7          |
| ----------------------------------- | --------------------------- | ------------------------- |
| `build` with 200 MDX pages          | 1.54 s                      | 0.22 s                    |
| `build` with 2 MDX pages            | 193 ms                      | 136 ms                    |
| dev server start with 200 MDX pages | 1.61 s                      | 0.17 s                    |
| install (npm, empty cache)          | 2.9 s, 104 packages, 9.9 MB | 1.0 s, 3 packages, 5.0 MB |

To leave satteri out (a project without MDX that wants the smallest install), install with
`npm install --omit=optional` or `pnpm install --no-optional`.

By default, `src/**/*.mdx` and `docs/**/*.{md,mdx}` are picked up; change it with `docs` in
`web-catalog.config.ts`.

## A component page

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };
export const Secondary: Story = {};
export const Disabled: Story = { args: { disabled: true } };
```

```mdx file=src/components/Button.mdx
import { ArgTypes, Canvas, Meta, Primary, Stories, Title } from 'web-catalog/blocks';

import * as ButtonStories from './Button.stories';

<Meta of={ButtonStories} />

<Title />

Buttons start an action. Keep the label short and start it with a verb.

<Primary />

## Disabled buttons

Explain nearby why a button is disabled.

<Canvas of={ButtonStories.Disabled} />

<ArgTypes of={ButtonStories} />

<Stories />
```

`<Meta of={ButtonStories} />` attaches the page to the stories file: it takes the component's title and
replaces the generated Autodocs page. The [doc blocks](./doc-blocks.md) then refer to those stories.

## A standalone page

Give the page its own title instead:

```mdx file=src/Introduction.mdx
import { Meta } from 'web-catalog/blocks';

<Meta title="Introduction" />

# Acme UI

Components for Acme's products. Start with the **Components** section in the sidebar.
```

## Using your own components

MDX can import and render your components (React or hono/jsx):

```mdx file=src/Colors.mdx
import { Meta } from 'web-catalog/blocks';

import { Button } from './components/Button';

<Meta title="Guides/Buttons in text" />

You can place a <Button label="real button" /> right in a paragraph.
```

Children written between a component's tags are Markdown rendered to DOM, not elements of your
framework, so pass content to your components through props.

## remark and rehype plugins

Pass plugins the same way as Storybook's docs addon, with `mdxPluginOptions` at the top level of
`web-catalog.config.ts`. satteri cannot run them, so MDX is then compiled with `@mdx-js/mdx`; install
it (`bun add -d @mdx-js/mdx remark-gfm`):

```ts nocheck
import remarkGfm from 'remark-gfm';
import { defineConfig } from 'web-catalog';

export default defineConfig({
  mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } },
});
```

## Notes

- On the dev server, saving an MDX file recompiles that page alone and re-renders it.
- MDX pages work with every renderer: the page itself is rendered by web-catalog, and stories inside it
  use your renderer.
