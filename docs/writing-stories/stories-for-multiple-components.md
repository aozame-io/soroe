# Stories for multiple components

Some components only make sense together: a `List` with `ListItem` rows, a `Tabs` with `Tab` panels.
Write the stories for the parent and render the children in `render`.

```tsx file=src/components/List.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';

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
import type { Meta, StoryObj } from 'web-catalog';

import { ListItem } from './ListItem';

const meta = { component: ListItem } satisfies Meta<typeof ListItem>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Selected: Story = { args: { selected: true, children: 'Selected item' } };
export const Unselected: Story = { args: { selected: false, children: 'Other item' } };
```

```tsx file=src/components/List.stories.tsx project=reuse
import type { Meta, StoryObj } from 'web-catalog';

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

`subcomponents` on the meta is accepted and typed. **Not yet supported:** Storybook shows the args
table of each subcomponent in a tab on the docs page; web-catalog does not display them yet.
