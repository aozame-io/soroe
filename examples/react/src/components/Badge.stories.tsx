import type { Meta, StoryObj } from '@soroe/soroe';

import { Badge } from './Badge';

const meta = {
  title: 'Components/Badge',
  component: Badge,
  args: { text: 'New', tone: 'info' },
  argTypes: {
    tone: { options: ['neutral', 'info', 'success', 'warning', 'danger'], control: 'select' },
    color: { control: { type: 'color', presetColors: ['#ffd6e7', '#d6f5ff', '#e8ffd6'] } },
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Info: Story = {};
export const Success: Story = { args: { tone: 'success', text: 'Paid' } };
// `beta` shows up in the sidebar's tag filter
export const Square: Story = {
  args: { pill: false, text: 'v1.2.0', tone: 'neutral' },
  tags: ['beta'],
};
