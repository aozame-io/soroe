# MDX

MDX files mix Markdown with components. Use them to write a component page by hand, or standalone
pages such as an introduction or usage guidelines. Install the MDX compiler (only needed when the
project has `.mdx` files):

```sh
bun add -d @mdx-js/mdx
```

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

## Notes

- On the dev server, saving an MDX file recompiles that page alone and re-renders it.
- MDX pages work with every renderer: the page itself is rendered by web-catalog, and stories inside it
  use your renderer.
