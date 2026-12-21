# Autodocs

Add the `autodocs` tag to a component's stories and web-catalog generates a docs page for it. The page
is listed first under the component in the sidebar, named "Docs".

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';

import { Button } from './Button';

/**
 * Buttons start an action. Use **one** primary button per view.
 *
 * - Secondary buttons for neutral actions
 * - Disabled buttons only when the reason is visible nearby
 */
const meta = {
  component: Button,
  tags: ['autodocs'],
  args: { label: 'Button' },
  argTypes: {
    size: { description: 'How much room the button takes', options: ['small', 'medium', 'large'] },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The main action of a view. */
export const Primary: Story = { args: { primary: true } };

export const Secondary: Story = {
  parameters: { docs: { description: { story: 'For everything that is not the main action.' } } },
};
```

To give every component a page, put the tag in the preview file (`tags: ['autodocs']`), and opt single
files out with `tags: ['!autodocs']`.

## What the page contains

From top to bottom:

1. the component's title;
2. its description: the JSDoc comment above the meta, or `parameters.docs.description.component`;
3. the first story, rendered, with a "Show code" toggle;
4. the args table, built from `argTypes` and the story's args;
5. every other story, each with its name, its JSDoc comment (or
   `parameters.docs.description.story`), the rendered story and its source.

Comments are written in Markdown. They are read from the source file without running it.

## Which stories are shown

A story is left out of the page when it:

- is a test (written with `.test()`);
- uses `mount` in its play function (it needs the play function to render);
- has `parameters.docs.disable: true`;
- has a tag configured with `hideFromAutodocs` in `web-catalog.config.ts`.

If some stories of the file carry the `autodocs` tag themselves, only those are shown.

Docs pages render their stories one after another, so module mocks and request handlers apply to each
story in turn.

## Args table

The table lists each arg with its description, its type and its default value, grouped by
`table.category`. Values come from `argTypes` and from the args themselves: web-catalog does not read
the component's TypeScript prop types. Describe props with `argTypes.<name>.description` and
`table: { type: { summary }, defaultValue: { summary } }` where the inferred information is not enough.
Hide a row with `table: { disable: true }`. Values are edited in the Controls panel of the story view;
the table itself is read-only.

`parameters.docs.argTypes` shapes the table with `include`, `exclude` (names or a regular expression)
and `sort` (`'alpha'`, `'requiredFirst'`). With `subcomponents` on the meta, the table gets a tab per
component ([Subcomponents](../writing-stories/stories-for-multiple-components.md#subcomponents)).

## Customizing the page

| Parameter                    | Effect                                                                 |
| ---------------------------- | ---------------------------------------------------------------------- |
| `docs.description.component` | Replaces the component description                                     |
| `docs.description.story`     | Replaces a story's description                                         |
| `docs.source`                | How source is shown ([Code panel](./code-panel.md))                    |
| `docs.canvas.sourceState`    | `'shown'` opens "Show code" by default, `'hidden'` removes it          |
| `docs.theme`                 | The page's theme, for example `themes.dark` from `web-catalog/theming` |
| `docs.disable`               | Leaves the story off the page                                          |
| `docs.argTypes`              | `include`, `exclude` and `sort` for the args table                     |
| `docs.extractArgTypes`       | Returns the argTypes of a component (used for subcomponent tabs)       |
| `docs.toc`                   | A table of contents beside the page ([Doc blocks](./doc-blocks.md))    |

To write the page yourself instead, create an MDX file with `<Meta of={…} />` for the same stories
(see [MDX](./mdx.md)); it replaces the generated page.

**Not yet supported:** a custom page template (`parameters.docs.page`) and per-story
`docs.story.inline` / `height`.
