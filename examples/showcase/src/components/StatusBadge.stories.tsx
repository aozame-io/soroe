import type { Meta, StoryObj } from '@soroe/soroe';

import { StatusBadge } from './StatusBadge';

const meta = {
  title: 'Components/StatusBadge',
  component: StatusBadge,
  args: { status: 'done' },
  parameters: {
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

export const Done: Story = {};
export const InReview: Story = { args: { status: 'review' } };
export const Blocked: Story = { args: { status: 'blocked' } };
