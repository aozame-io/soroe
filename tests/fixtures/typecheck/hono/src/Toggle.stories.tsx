import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';

import { Toggle } from './Toggle';

const meta = {
  component: Toggle,
  args: { label: 'Notifications', onToggle: fn() },
} satisfies Meta<typeof Toggle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Off: Story = {};
export const On: Story = { args: { defaultOn: true } };

// @ts-expect-error -- `defaultOn` is a boolean
export const Wrong: Story = { args: { defaultOn: 'yes' } };
