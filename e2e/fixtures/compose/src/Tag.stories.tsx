import type { Meta, StoryObj } from '@soroe/soroe';

import { Tag } from './Tag';

const meta = {
  title: 'Parts/Tag',
  component: Tag,
  args: { text: 'New' },
  argTypes: { tone: { control: 'select', options: ['plain', 'hot'] } },
} satisfies Meta<typeof Tag>;
export default meta;
type Story = StoryObj<typeof meta>;

export const New: Story = {};
export const Hot: Story = { args: { text: 'Hot', tone: 'hot' } };
