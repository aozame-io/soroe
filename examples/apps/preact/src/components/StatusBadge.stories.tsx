import type { Meta, StoryObj } from '@soroe/soroe';

import { StatusBadge } from './StatusBadge';

const meta = {
  title: 'Components/StatusBadge',
  component: StatusBadge,
  args: { status: 'paid' },
  argTypes: { status: { control: 'inline-radio', options: ['paid', 'pending', 'refunded'] } },
} satisfies Meta<typeof StatusBadge>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Paid: Story = {};
export const Pending: Story = { args: { status: 'pending' } };
export const Refunded: Story = { args: { status: 'refunded' } };
