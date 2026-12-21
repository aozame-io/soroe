# What's a story?

A story captures one rendered state of a component. A button might have a primary story, a disabled
story and a story with a very long label. Each one is a small object that says which component to
render and with which inputs. web-catalog lists every story in the sidebar and renders the selected
one on the canvas.

Stories live in files named `*.stories.ts(x)` (or `.js`, `.jsx`, `.mjs`), usually next to the
component. The file follows the Component Story Format (CSF):

- the **default export** (the _meta_) describes the component: its sidebar title, the component
  itself, and settings shared by all stories of the file;
- every **named export** is a story.

Take this component:

```tsx file=src/components/Badge.tsx
export type BadgeProps = { label: string; tone?: 'neutral' | 'success' | 'danger' };

const colors = { neutral: '#e3e6ea', success: '#c8f0d4', danger: '#fbd5d5' };

export function Badge({ label, tone = 'neutral' }: BadgeProps) {
  return (
    <span style={{ padding: '2px 8px', borderRadius: 999, background: colors[tone] }}>{label}</span>
  );
}
```

Its stories:

```tsx file=src/components/Badge.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';

import { Badge } from './Badge';

const meta = {
  title: 'Components/Badge',
  component: Badge,
  args: { label: 'Draft' },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Neutral: Story = {};

export const Success: Story = {
  args: { tone: 'success', label: 'Published' },
};

export const Danger: Story = {
  args: { tone: 'danger', label: 'Rejected' },
};
```

This gives a `Components/Badge` entry in the sidebar with three stories. Their URLs use ids made from
the title and the export name, such as `?path=/story/components-badge--success`; the rules are the
same as Storybook's, so links keep working when you move stories between the two tools.

## Args

`args` are the inputs of a story. With a `component` and no `render` function, web-catalog renders the
component with the args as its props. Args set on the meta apply to every story of the file, and a
story's own args are merged on top: `Success` above renders `<Badge label="Published" tone="success" />`.

Args are also what the **Controls** panel edits. Change the label in the panel and the story re-renders
with the new value, without remounting the component. The changed args are written to the URL, so you
can share the exact state you are looking at.

When a story needs more than "the component with these props", give it a `render` function. It
receives the args and returns what to show:

```tsx file=src/components/BadgeRow.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';

import { Badge } from './Badge';

const meta = {
  title: 'Components/Badge/Row',
  component: Badge,
  args: { label: 'Status' },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AllTones: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 8 }}>
      <Badge {...args} tone="neutral" />
      <Badge {...args} tone="success" />
      <Badge {...args} tone="danger" />
    </div>
  ),
};
```

Read more in [Args](../writing-stories/args.md).

## Typing stories

`Meta` and `StoryObj` come from `web-catalog`. Writing the meta with `satisfies Meta<typeof Badge>`
and the stories as `StoryObj<typeof meta>` lets TypeScript check every arg against the component's
props, and knows which required props the meta already provides. You can also use the newer
[CSF Factories](../writing-stories/csf-factories.md) style, where the types follow from the preview
file without annotations.

## What else a story can hold

| Field        | What it does                                                                 | Read more                                                   |
| ------------ | ---------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `parameters` | Static settings for addons and features (layout, backgrounds, a11y rules...) | [Parameters](../writing-stories/parameters.md)              |
| `decorators` | Wrap the story in extra markup or providers                                  | [Decorators](../writing-stories/decorators.md)              |
| `play`       | Interact with the rendered story and assert on the result                    | [Play function](../writing-stories/play-function.md)        |
| `loaders`    | Fetch data before the story renders                                          | [Loaders](../writing-stories/loaders.md)                    |
| `tags`       | Control where the story shows up (sidebar, docs, tests)                      | [Tags](../writing-stories/tags.md)                          |
| `argTypes`   | Describe args: their control, options and documentation                      | [ArgTypes](../api/arg-types.md)                             |
| `globals`    | Pin toolbar values (theme, viewport, locale) for the story                   | [Toolbars & globals](../essentials/toolbars-and-globals.md) |
