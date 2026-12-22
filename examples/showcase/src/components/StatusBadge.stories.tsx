import type { Meta, StoryObj } from '@soroe/soroe';

import { StatusBadge } from './StatusBadge';

const meta = {
  title: 'Components/StatusBadge',
  component: StatusBadge,
  args: { status: 'paid' },
  parameters: {
    tools: ['vision', 'backgrounds'],
    tryThis: {
      feature: 'Color blindness and backgrounds',
      steps: [
        'Vision simulator in the toolbar: the words still tell the states apart.',
        'Background menu: see it on paper, mint or night.',
      ],
      docs: 'essentials/backgrounds',
    },
  },
} satisfies Meta<typeof StatusBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Paid: Story = {};
export const Pending: Story = { args: { status: 'pending' } };
export const Refunded: Story = { args: { status: 'refunded' } };
