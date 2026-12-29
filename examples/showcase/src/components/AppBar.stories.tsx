import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';

import { AppBar } from './AppBar';

const meta = {
  title: 'Components/AppBar',
  component: AppBar,
  args: { appName: 'Team Board', current: 'dashboard', onOpen: fn() },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof AppBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const OpensAPage: Story = {
  // The test looks for English words
  globals: { locale: 'en' },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('link', { name: 'Projects' }));
    await expect(args.onOpen).toHaveBeenCalledWith('projects');
  },
};
