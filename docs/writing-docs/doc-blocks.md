# Doc blocks

Doc blocks are the components that make up a docs page. Autodocs pages are assembled from them, and
MDX pages import them from `web-catalog/blocks`. Blocks that take `of` accept a stories module
(`of={ButtonStories}`) or one story (`of={ButtonStories.Primary}`); without `of` they use the stories
attached with `<Meta of={…} />`.

| Block           | Renders                                                                                                      |
| --------------- | ------------------------------------------------------------------------------------------------------------ |
| `<Meta>`        | Nothing. `of` attaches the page to a stories file; `title` names a standalone page                           |
| `<Title>`       | The component's name, or its children                                                                        |
| `<Subtitle>`    | A subtitle from its children                                                                                 |
| `<Description>` | The JSDoc comment of the component, or of the story given in `of`                                            |
| `<Primary>`     | The first story of the attached file, with "Show code"                                                       |
| `<Canvas>`      | One story with "Show code". `sourceState="hidden"` removes the toggle                                        |
| `<Story>`       | One story, rendered only                                                                                     |
| `<Stories>`     | Every story but the first, each with a heading. `includePrimary` adds the first; `title` changes the heading |
| `<ArgTypes>`    | The args table                                                                                               |
| `<Controls>`    | The same table as `<ArgTypes>` (values are edited in the Controls panel)                                     |
| `<Source>`      | Highlighted source of a story, or of the `code` you pass, in `language`                                      |

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';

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
  ArgTypes,
  Canvas,
  Description,
  Meta,
  Source,
  Story,
  Subtitle,
  Title,
} from 'web-catalog/blocks';

import * as ButtonStories from './Button.stories';

<Meta of={ButtonStories} />

<Title />

<Subtitle>Start an action</Subtitle>

<Description of={ButtonStories.Primary} />

<Canvas of={ButtonStories.Primary} />

A small button, without its code:

<Story of={ButtonStories.Small} />

<ArgTypes of={ButtonStories} />

Styles live in a separate file:

<Source language="css" code=".button { border-radius: 6px; }" />
```

## Not yet supported

`ColorPalette` / `ColorItem`, `IconGallery` / `IconItem`, `Typeset`, `Markdown`, `Unstyled`,
`Wrapper`, `TableOfContents` and the `useOf` hook are not available yet. `<Controls>` does not edit
values from the docs page.
