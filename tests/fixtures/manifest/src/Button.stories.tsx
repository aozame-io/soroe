import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';

import { Button } from './Button';
import { longLabel } from './data';

/** Buttons start an action. */
const meta = {
  title: 'Components/Button',
  component: Button,
  args: { label: 'Save', variant: 'primary', onClick: fn() },
} satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

/** The default look. */
export const Primary: Story = {};
export const Disabled: Story = { args: { ...Primary.args, disabled: true } };
export const Long: Story = { args: { label: longLabel, variant: 'secondary' } };
export const Hidden: Story = { tags: ['!manifest'] };
export const Row: Story = {
  render: (args) => (
    <div>
      <Button {...args} />
    </div>
  ),
};
