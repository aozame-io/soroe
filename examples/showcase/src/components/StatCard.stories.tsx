import type { Meta, StoryObj } from '@soroe/soroe';

import { StatCard } from './StatCard';

const meta = {
  title: 'Components/StatCard',
  component: StatCard,
  args: { label: 'Revenue', value: '$2,418.00' },
  parameters: { tools: ['zoom', 'link'] },
} satisfies Meta<typeof StatCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Up: Story = { args: { change: 12 } };
export const Down: Story = { args: { change: -4 } };
export const WithoutChange: Story = { args: { label: 'Coffees', value: '4' } };
