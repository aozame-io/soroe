import type { Meta, StoryObj } from 'web-catalog';
import { fn } from 'web-catalog';

import { Button } from './Button';

/**
 * Buttons trigger an action. Use **one** `primary` button per view.
 *
 * - `secondary` for neutral actions
 * - `danger` for destructive ones
 */
const meta = {
  title: 'Components/Button',
  component: Button,
  tags: ['autodocs'],
  args: { label: 'Button', onClick: fn() },
  argTypes: {
    variant: {
      options: ['primary', 'secondary', 'danger', 'ghost'],
      control: 'select',
      description: 'Visual style',
    },
    size: { options: ['small', 'medium', 'large'], description: 'How large should the button be?' },
    label: { description: 'Button contents' },
    disabled: { control: 'boolean' },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: { variant: 'primary' },
};

export const Secondary: Story = {
  args: { variant: 'secondary' },
};

/** Destructive actions, e.g. deleting data. Ask for confirmation first. */
export const Danger: Story = {
  args: { variant: 'danger', label: 'Delete' },
};

export const Large: Story = {
  args: { size: 'large', label: 'Large button' },
};

export const WithIcon: Story = {
  name: 'With icon',
  args: { icon: <span aria-hidden>★</span>, label: 'Starred' },
};

export const AllVariants: Story = {
  parameters: { docs: { description: { story: 'Every variant side by side.' } } },
  render: (args) => (
    <div style={{ display: 'flex', gap: 8 }}>
      <Button {...args} variant="primary" />
      <Button {...args} variant="secondary" />
      <Button {...args} variant="danger" />
      <Button {...args} variant="ghost" />
    </div>
  ),
};
