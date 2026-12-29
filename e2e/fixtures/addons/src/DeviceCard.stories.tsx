import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';

import { DeviceCard } from './DeviceCard';

const meta = { title: 'Parts/Device', component: DeviceCard } satisfies Meta<typeof DeviceCard>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Own: Story = {};
export const OnAnIPad: Story = {
  globals: { viewport: { value: 'ipadpro13', isRotated: false } },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId('device')).toHaveTextContent('tablet ipados');
  },
};
export const OwnAgain: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId('device')).toHaveTextContent(/^desktop/u);
  },
};
