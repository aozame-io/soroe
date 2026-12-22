/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { Tags, type TagsProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * 短い言葉の並びです。付いているラベルや、効いている絞り込みなど。
 *
 * - `onRemove` を渡すと、1 つずつ外せる。外したあと、フォーカスは隣のボタンに移る
 * - `removeLabel` には、どれを外すかも入れる（「new を外す」）。全部が「外す」だと、聞いて区別できない
 * - 1 つだけの短い言葉は `Badge`
 */
const meta: Meta<TagsProps> = {
  title: '部品/Tags',
  component: Tags,
  args: {
    label: 'Filters',
    items: ['new', 'stable', 'docs'].map((id) => ({ id, title: id })),
  },
  argTypes: { items: { control: false } },
};
export default meta;

function Removable({ items: first, ...props }: TagsProps) {
  const [items, setItems] = useState(first);
  return (
    <Tags
      {...props}
      items={items}
      onRemove={(id) => setItems(items.filter((item) => item.id !== id))}
    />
  );
}

export const Default: StoryObj<TagsProps> = {};
export const Remove: StoryObj<TagsProps> = {
  render: (args) => <Removable {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Remove stable' }));
    await expect(canvas.getByRole('button', { name: 'Remove docs' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(canvas.getByRole('button', { name: 'Remove new' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(canvas.getByRole('list', { name: 'Filters' })).toHaveFocus();
  }),
};
