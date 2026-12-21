import type { Meta, StoryObj } from '@soroe/soroe';
import { html } from 'lit';

import './StatusBadge';

type Args = { status: 'paid' | 'pending' | 'refunded' };

const meta = {
  title: 'Components/StatusBadge',
  component: 'ui-status-badge',
  args: { status: 'paid' },
  argTypes: { status: { control: 'inline-radio', options: ['paid', 'pending', 'refunded'] } },
  render: (a) => html`<ui-status-badge status=${a.status}></ui-status-badge>`,
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<Args>;

export const Paid: Story = {};
export const Pending: Story = { args: { status: 'pending' } };
export const Refunded: Story = { args: { status: 'refunded' } };
