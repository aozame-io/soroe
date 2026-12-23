# Stories for multiple components

Some components only make sense together: a `List` with `ListItem` rows, a `Tabs` with `Tab` panels.
Write the stories for the parent and render the children in `render`.

```tsx file=src/components/List.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { List } from './List';
import { ListItem } from './ListItem';

const meta = {
  component: List,
  subcomponents: { ListItem },
} satisfies Meta<typeof List>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const OneItem: Story = {
  render: (args) => (
    <List {...args}>
      <ListItem>Apples</ListItem>
    </List>
  ),
};

export const ManyItems: Story = {
  render: (args) => (
    <List {...args}>
      <ListItem selected>Apples</ListItem>
      <ListItem>Pears</ListItem>
      <ListItem>Plums</ListItem>
    </List>
  ),
};
```

## Reusing child stories

When the child component has stories of its own, reuse their args so the parent's stories change with
them:

```tsx file=src/components/ListItem.stories.tsx project=main,reuse
import type { Meta, StoryObj } from '@soroe/soroe';

import { ListItem } from './ListItem';

const meta = { component: ListItem } satisfies Meta<typeof ListItem>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Selected: Story = { args: { selected: true, children: 'Selected item' } };
export const Unselected: Story = { args: { selected: false, children: 'Other item' } };
```

```tsx file=src/components/List.stories.tsx project=reuse
import type { Meta, StoryObj } from '@soroe/soroe';

import { List } from './List';
import { ListItem } from './ListItem';
import { Selected, Unselected } from './ListItem.stories';

const meta = { component: List } satisfies Meta<typeof List>;
export default meta;

export const Mixed: StoryObj<typeof meta> = {
  render: (args) => (
    <List {...args}>
      <ListItem {...Selected.args} />
      <ListItem {...Unselected.args} />
    </List>
  ),
};
```

## Subcomponents

On a docs page (with the `autodocs` tag), the args table gets one tab for the component and one for
each entry of `subcomponents`. The rows come from each component's props
([docgen](../writing-docs/autodocs.md#docgen)); `parameters.docs.extractArgTypes`, a function that
receives the component and returns its argTypes, replaces that:

```tsx file=src/components/ListDocs.stories.tsx
import type { ArgTypes, Meta, StoryObj } from '@soroe/soroe';

import { List } from './List';
import { ListItem } from './ListItem';

const described = new Map<unknown, ArgTypes>([
  [
    ListItem,
    {
      selected: { description: 'Marks the current row', control: 'boolean' },
      children: { description: 'Row content', control: 'text' },
    },
  ],
]);

const meta = {
  title: 'Lists/Documented',
  component: List,
  subcomponents: { ListItem },
  tags: ['autodocs'],
  parameters: {
    docs: { extractArgTypes: (component: unknown) => described.get(component) ?? {} },
  },
} satisfies Meta<typeof List>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
```

The component's own tab uses the story's argTypes as usual. `parameters.docs.argTypes` takes
`include`, `exclude` and `sort`, like [`parameters.controls`](../essentials/controls.md#configuring-the-panel),
to shape the docs table.

[AI agents](../ai/tools.md) read the subcomponents too: `docs show` prints the props and description of each
one. A component that is in no story file's `component` or `subcomponents` is one that agents do not know
about, even when a story draws it.
