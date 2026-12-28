# MDX

MDX files mix Markdown with components. Use them to write a component page by hand, or standalone
pages such as an introduction or usage guidelines. MDX comes with the MDX addon,
`@soroe/addon-mdx`, as it does with Storybook's docs addon:

```sh
bun add -d @soroe/addon-mdx
```

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: ['@soroe/addon-mdx'],
});
```

Without the addon, `.mdx` files are left out of the catalog (with a warning). A main.ts copied from
Storybook that lists `@storybook/addon-docs` (with its options) uses this addon when it is installed. The addon compiles
pages with `satteri`, an MDX compiler written in Rust, and with `@mdx-js/mdx` when
[remark / rehype plugins](#remark-and-rehype-plugins) other than `remark-gfm` are configured. Both render the same pages;
satteri is much faster (measured on 4 cores, Bun 1.5.0):

|                                     | `@mdx-js/mdx` 3.1.1         | `satteri` 0.11.7          |
| ----------------------------------- | --------------------------- | ------------------------- |
| `build` with 200 MDX pages          | 1.54 s                      | 0.22 s                    |
| `build` with 2 MDX pages            | 193 ms                      | 136 ms                    |
| dev server start with 200 MDX pages | 1.61 s                      | 0.17 s                    |
| install (npm, empty cache)          | 2.9 s, 104 packages, 9.9 MB | 1.0 s, 3 packages, 5.0 MB |

By default, `src/**/*.mdx` and `docs/**/*.{md,mdx}` are picked up; change it with `docs` in
`soroe.config.ts`.

## A component page

![An MDX page for Button: the title with badges, a live story with a Show code link, text and a table of props](../images/mdx.webp)

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };
export const Secondary: Story = {};
export const Disabled: Story = { args: { disabled: true } };
```

```mdx file=src/components/Button.mdx
import { Canvas, Controls, Meta, Primary, Stories, Title } from '@soroe/soroe/blocks';

import * as ButtonStories from './Button.stories';

<Meta of={ButtonStories} />

<Title />

Buttons start an action. Keep the label short and start it with a verb.

<Primary />

## Disabled buttons

Explain nearby why a button is disabled.

<Canvas of={ButtonStories.Disabled} />

<Controls />

<Stories />
```

`<Meta of={ButtonStories} />` attaches the page to the stories file: it takes the component's title and
replaces the generated Autodocs page. The [doc blocks](./doc-blocks.md) then refer to those stories.

## A standalone page

Give the page its own title instead:

```mdx file=src/Introduction.mdx
import { Meta } from '@soroe/soroe/blocks';

<Meta title="Introduction" />

# Sample UI

Components for Acme's products. Start with the **Components** section in the sidebar.
```

## Links to other pages

Link to a page or a story of the catalog with its address, from `?path=` on:

```md
See the [Button page](?path=/docs/components-button--docs) or
[its disabled state](?path=/story/components-button--disabled).
```

Such a link opens the page or the story, and nothing else of the address counts. For an address with more in it, such
as `&compare=slider`, or one that is not a page or a story, write `<a href="./?path=…" target="_top">`: the browser
then loads that address.

## Using your own components

MDX can import and render your components (React or hono/jsx):

```mdx file=src/Colors.mdx
import { Meta } from '@soroe/soroe/blocks';

import { Button } from './components/Button';

<Meta title="Guides/Buttons in text" />

You can place a <Button label="real button" /> right in a paragraph.
```

Children written between a component's tags are Markdown rendered to DOM, not elements of your
framework, so pass content to your components through props.

## Pages in more than one language

_Added after 0.1.0-alpha.5 ([what's new](../whats-new.md))._

A page can import other MDX pages. Export some of them as `translations`, and the page shows the one for the
`locale` global (or the default locale of the [i18n addon](../addons/bundled/i18n.md)). `ja` is used for `ja-JP` too:

```mdx nocheck
import { Meta } from '@soroe/soroe/blocks';

import Ja from './ja/Introduction.mdx';
import Zh from './zh/Introduction.mdx';

export const translations = { ja: Ja, zh: Zh };

<Meta title="Introduction" />

# Sample UI
```

The translations need no `<Meta>`. Keep them out of the [`docs` globs](../configure/index.md), for example with
`docs: ['docs/*.mdx']`, or they show up in the sidebar as pages of their own.

## remark and rehype plugins

Pass plugins as you would to Storybook's docs addon, with `mdxPluginOptions` in the addon's options.
`remark-gfm` on its own (tables, strikethrough, task lists, footnotes) needs nothing but itself
(`bun add -d remark-gfm`): satteri has the same syntax built in and stays the compiler.

```ts nocheck
import { defineConfig } from '@soroe/soroe';
import remarkGfm from 'remark-gfm';

export default defineConfig({
  addons: [
    {
      name: '@soroe/addon-mdx',
      options: { mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } } },
    },
  ],
});
```

satteri cannot run other plugins, or `remark-gfm` with options. MDX is then compiled with
`@mdx-js/mdx`; install it as well (`bun add -d @mdx-js/mdx`).

## Notes

- On the dev server, saving an MDX file recompiles that page alone and re-renders it.
- A fenced code block that names its language (` ```tsx `) is highlighted and gets a copy button,
  like a `<Source>`.
- MDX pages work with every renderer: the page itself is rendered by Soroe, and stories inside it
  use your renderer.
