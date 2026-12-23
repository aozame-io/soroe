# 多个组件的故事

有些组件只有组合在一起才有意义：`List` 与 `ListItem` 行，`Tabs` 与 `Tab` 面板。请为父组件编写故事，并在 `render` 中渲染子组件。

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

## 重用子组件的故事 {#reusing-child-stories}

如果子组件有自己的故事，请重用它们的 args，这样父组件的故事会随之变化：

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

## 子组件 {#subcomponents}

在文档页（带有 `autodocs` 标签）中，args 表为组件显示一个标签页，并为 `subcomponents` 的每一项各显示一个。各行来自每个组件的 props
（[docgen](../writing-docs/autodocs.md#docgen)）；`parameters.docs.extractArgTypes` 是一个接收组件并返回其 argTypes 的函数，可以取代这一来源：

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

组件自身的标签页照常使用故事的 argTypes。与 [`parameters.controls`](../essentials/controls.md#configuring-the-panel) 一样，
`parameters.docs.argTypes` 接受 `include`、`exclude` 和 `sort`，用于调整文档中的表格。

[AI 代理](../ai/tools.md)也会读取子组件：`docs show` 会输出每个子组件的 props 和说明。如果一个组件不在任何故事文件的 `component` 或 `subcomponents` 中，
即使有故事渲染了它，代理也不会知道它的存在。

<!-- translated from: c88eefbf7c46 -->
