/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { Tags, type TagsProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * A row of short words, such as labels or active filters.
 *
 * - With `onRemove`, each can be removed. The focus then moves to the button beside it
 * - Say in `removeLabel` which one is removed ("Remove new"). If all say "Remove", they sound the
 *   same
 * - For a single short word, use `Badge`
 */
const meta: Meta<TagsProps> = {
  title: 'Components/Tags',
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
