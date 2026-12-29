import { Card } from '@najimu/ui/react';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';

import { team } from '../lib/tasks';
import { TeamList } from './TeamList';

const meta = {
  title: 'Components/TeamList',
  component: TeamList,
  decorators: [
    (Story) => (
      <Card style={{ width: 320 }}>
        <Story />
      </Card>
    ),
  ],
  args: { members: team, onOpen: fn() },
} satisfies Meta<typeof TeamList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const OpensAMember: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('link', { name: /Ben Carter/u }));
    await expect(args.onOpen).toHaveBeenCalledWith('Ben Carter');
  },
};
