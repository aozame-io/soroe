import type { Meta, StoryObj } from '@soroe/soroe';

import { StatusBadge } from './StatusBadge';

const meta = {
  title: 'Components/StatusBadge',
  component: StatusBadge,
  args: { status: 'paid' },
  parameters: {
    tools: ['vision', 'backgrounds', 'color'],
    tryThis: {
      feature: 'Colors, contrast and backgrounds',
      steps: [
        'Press C and click the badge, then its text: the CSS variable of the color, and the contrast.',
        'Vision simulator in the toolbar: the words still tell the states apart.',
        'Background menu: see it on paper, mint or night, or with a grid.',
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
