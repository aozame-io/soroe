import type { Meta, StoryObj } from '@soroe/soroe';

import { Panel } from './Panel';

const meta = {
  title: 'Parts/Panel',
  component: Panel,
  args: { title: 'Panel' },
} satisfies Meta<typeof Panel>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
