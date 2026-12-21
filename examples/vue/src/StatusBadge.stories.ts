import type { Meta, StoryObj } from '@soroe/soroe';
import { h } from 'vue';

import CardFrame from './CardFrame.vue';
import StatusBadge from './StatusBadge.vue';

type Args = { name: string; status: 'online' | 'away' | 'offline' };

/** An Options API component and a template-only component, side by side. */
const meta: Meta<Args> = {
  title: 'vue/StatusBadge',
  component: StatusBadge,
  args: { name: 'Aoi', status: 'online' },
  argTypes: { status: { control: 'inline-radio', options: ['online', 'away', 'offline'] } },
  parameters: { layout: 'centered' },
};
export default meta;

type Story = StoryObj<Args>;

export const Online: Story = {};
export const Away: Story = { args: { status: 'away' } };

export const InACard: Story = {
  render: (args) =>
    h(CardFrame, null, () => [
      h(StatusBadge, args),
      h(StatusBadge, { name: 'Ren', status: 'offline' }),
    ]),
};
