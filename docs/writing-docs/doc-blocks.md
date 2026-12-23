# Doc blocks

Doc blocks are the components that make up a docs page. Autodocs pages are assembled from them, and
MDX pages import them from `@soroe/soroe/blocks`. Blocks that take `of` accept a stories module
(`of={ButtonStories}`) or one story (`of={ButtonStories.Primary}`); without `of` they use the stories
attached with `<Meta of={…} />`. MDX pages need the [MDX addon](./mdx.md):

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: ['@soroe/addon-mdx'],
});
```

| Block           | Renders                                                                                                                                                                                                                                                                                   |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<Meta>`        | Nothing. `of` attaches the page to a stories file; `title` names a standalone page                                                                                                                                                                                                        |
| `<Title>`       | The component's name, or its children                                                                                                                                                                                                                                                     |
| `<Subtitle>`    | Its children, else `parameters.componentSubtitle` or `docs.subtitle`                                                                                                                                                                                                                      |
| `<Description>` | `docs.description.component`, the JSDoc comment of the meta or the component; or of the story given in `of`                                                                                                                                                                               |
| `<Primary>`     | The first story of the attached file, with "Show code"                                                                                                                                                                                                                                    |
| `<Canvas>`      | One story with "Show code". `sourceState`: `"shown"` opens it, `"none"` removes it; `additionalActions` adds buttons; `story` takes the props of `<Story>`; `withToolbar` adds zoom buttons, a button that renders the story from the start, and a link that opens the story in a new tab |
| `<Story>`       | One story, rendered only. `inline={false}` uses an iframe, `height` sets its height (default: `docs.story`)                                                                                                                                                                               |
| `<Stories>`     | Every story but the first, each with a heading. `includePrimary` adds the first; `title` changes the heading                                                                                                                                                                              |
| `<ArgTypes>`    | The args table, to read. `include`, `exclude` and `sort` default to `parameters.docs.argTypes`                                                                                                                                                                                            |
| `<Controls>`    | The args table with controls: an edit renders the story again wherever it is on the page. `include`, `exclude` and `sort` default to `parameters.docs.controls`                                                                                                                           |
| `<Source>`      | The code of a story, as under its `<Canvas>`, or the `code` you pass, highlighted, with a copy button. `language`, `type`, `format`, `transform` and `dark` win over `parameters.docs.source`                                                                                             |
| `<Heading>`     | An `<h2>` with an id from its text (`disableAnchor` leaves the id out). `<Subheading>` is the `<h3>`                                                                                                                                                                                      |
| `<Anchor>`      | Its children, in the element that a link to the story (`#anchor--<story id>`) scrolls to                                                                                                                                                                                                  |
| `<Markdown>`    | A Markdown string (GitHub flavored), for example a README imported as text                                                                                                                                                                                                                |
| `<Unstyled>`    | Its children without the docs page's typography; `<Wrapper>` puts them in a sans-serif font                                                                                                                                                                                               |

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

/** The main action of a view. */
export const Primary: Story = { args: { primary: true } };
export const Small: Story = { args: { size: 'small' } };
```

```mdx file=src/components/Button.mdx
import {
  Canvas,
  Controls,
  Description,
  Meta,
  Source,
  Story,
  Subtitle,
  Title,
} from '@soroe/soroe/blocks';

import * as ButtonStories from './Button.stories';

<Meta of={ButtonStories} />

<Title />

<Subtitle>Start an action</Subtitle>

<Description of={ButtonStories.Primary} />

<Canvas of={ButtonStories.Primary} />

A small button, without its code:

<Story of={ButtonStories.Small} />

<Controls of={ButtonStories.Primary} />

Styles live in a separate file:

<Source language="css" code=".button { border-radius: 6px; }" />
```

Headings written in Markdown get ids too (as `rehype-slug` gives them in Storybook): lower case,
punctuation removed, spaces turned into `-`, and `-1`, `-2`… when a heading repeats on the page.

## Style guides

![A Foundations page made with doc blocks: color palettes with the name and value of each color](../images/doc-blocks.webp)

`<ColorPalette>`, `<IconGallery>` and `<Typeset>` document design tokens. They need no stories, so a
page with only `<Meta title="…" />` can use them.

| Block            | Renders                                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------ |
| `<ColorPalette>` | A table of `<ColorItem>` rows                                                                                |
| `<ColorItem>`    | `title`, `subtitle` and a swatch for each of `colors`: a list of colors, or an object of label → color       |
| `<IconGallery>`  | A grid of `<IconItem>`: each shows its children (the icon) and `name`                                        |
| `<Typeset>`      | `sampleText` (or a default sentence) in each of `fontSizes` (numbers are pixels), `fontFamily`, `fontWeight` |

```mdx file=src/StyleGuide.mdx
import {
  ColorItem,
  ColorPalette,
  IconGallery,
  IconItem,
  Markdown,
  Meta,
  Typeset,
} from '@soroe/soroe/blocks';

<Meta title="Design/Style guide" />

# Style guide

## Colors

<ColorPalette>
  <ColorItem title="Brand" subtitle="Buttons and links" colors={['#1ea7fd', '#0b6aa2']} />
  <ColorItem title="Gray" subtitle="Text" colors={{ text: '#333', muted: '#666' }} />
</ColorPalette>

## Type

<Typeset fontSizes={[12, 16, 24]} fontWeight={400} fontFamily="system-ui, sans-serif" />

## Icons

<IconGallery>
  <IconItem name="dot">
    <svg viewBox="0 0 10 10" aria-hidden="true">
      <circle cx="5" cy="5" r="4" />
    </svg>
  </IconItem>
</IconGallery>

<Markdown>
{`
  ## Changelog

- Added the brand colors
  `}
  </Markdown>
```

## Table of contents

`parameters.docs.toc` puts a table of contents beside docs pages, generated and MDX alike. Set it to
`true`, or to an object:

| Key                | Does                                                                      |
| ------------------ | ------------------------------------------------------------------------- |
| `headingSelector`  | Headings to list (default `h3`: the story names on a generated page)      |
| `ignoreSelector`   | Headings to leave out (default `.docs-story *, .skip-toc`)                |
| `contentsSelector` | Where to look for headings (default: the page)                            |
| `title`            | A title above the list (without it, the title is for screen readers only) |
| `disable`          | Keeps the empty column, so the layout stays the same, but lists nothing   |

```ts file=.soroe/preview.ts
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: {
    docs: { toc: { headingSelector: 'h2, h3', title: 'On this page' } },
  },
};
export default preview;
```

Headings inside stories are never listed. The column is hidden on screens narrower than 768px.

## Your own blocks in React

Docs pages are built without React, so they work with every framework. A project that has React
installed and loads the [Storybook compatibility plugin](../migration.md#6-run-both-side-by-side) can write
its own blocks in React as on Storybook: import the blocks from `@storybook/addon-docs/blocks` in a
`.tsx` file and read the page with `useOf`.

```tsx nocheck
import { Canvas, Description, useOf } from '@storybook/addon-docs/blocks';

export const Overview = () => {
  const { csfFile, preparedMeta } = useOf('meta', ['meta']);
  const first = Object.values(csfFile.stories).find((s) => s.tags.includes('overview'));
  return (
    <>
      <Description />
      {first && <Canvas of={first.moduleExport} sourceState="none" />}
      <p>{preparedMeta.parameters.fileName}</p>
    </>
  );
};
```

React components on the page (in MDX or in `parameters.docs.page`) then render with React, and
these parameters work as in Storybook:

| Parameter         | What it does                                                                                     |
| ----------------- | ------------------------------------------------------------------------------------------------ |
| `docs.page`       | Replaces the generated page of a component, usually with an MDX template (`<Meta isTemplate />`) |
| `docs.container`  | A React component around the page; it gets `context` (`channel`, `projectAnnotations`)           |
| `docs.components` | Components for the MDX elements (`h1`, `code`, `a`, ...)                                         |

`useOf` returns `{ type: 'meta', csfFile, preparedMeta }`, `{ type: 'story', story }` or
`{ type: 'component', component }` for `'meta'`, `'story'`, `'component'`, a stories file or one of
its stories. `HeaderMdx`, `HeadersMdx`, `AnchorMdx`, `CodeOrSourceMdx` and `DocsContainer` come
from the same import.

## Not yet supported

The `TableOfContents` component itself (use `parameters.docs.toc`) is not available.
`unsafeTocbotOptions` is ignored. Without the compatibility plugin, `useOf` works in MDX pages but React components are mounted by the project's renderer.
