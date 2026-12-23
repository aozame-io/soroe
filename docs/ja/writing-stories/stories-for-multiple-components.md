# 複数のコンポーネントのストーリー

`List` とその行の `ListItem`、`Tabs` とそのパネルの `Tab` のように、組み合わせて初めて意味を持つコンポーネントがあります。親の
ストーリーを書き、`render` で子を描画してください。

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

## 子のストーリーを再利用する {#reusing-child-stories}

子のコンポーネントにストーリーがあれば、その args を再利用します。子のストーリーを変えると、親のストーリーも一緒に変わります。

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

## サブコンポーネント {#subcomponents}

ドキュメントページ（`autodocs` タグ付き）の args の表には、コンポーネントのタブと、`subcomponents` の項目ごとのタブが
付きます。表の行は各コンポーネントの props（[docgen](../writing-docs/autodocs.md#docgen)）から作ります。別の方法で作るには、コンポーネントを受け取って
argTypes を返す関数を `parameters.docs.extractArgTypes` に渡します。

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

コンポーネント自身のタブはいつもどおりストーリーの argTypes を使います。`parameters.docs.argTypes` は、
[`parameters.controls`](../essentials/controls.md#configuring-the-panel) と同じく `include`、`exclude`、`sort` を持ち、
ドキュメントの表の内容を調整します。

サブコンポーネントは [AI エージェント](../ai/tools.md)も読みます。`docs show` が、それぞれの props と説明を出力します。どのストーリーファイルの
`component` にも `subcomponents` にも無いコンポーネントは、ストーリーが描画していてもエージェントには伝わりません。

<!-- translated from: c88eefbf7c46 -->
