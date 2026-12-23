import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, userEvent, within } from '@soroe/soroe/test';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button', onClick: fn() },
  argTypes: { size: { control: 'radio' } },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };

export const Clicked: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button'));
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};

export const Rendered: Story = {
  render: (args) => <Button {...args} label={`${args.label}!`} />,
};

// The types have to reach this file: were they `any`, the line below would be no error.
// @ts-expect-error -- `size` only accepts 'small' | 'medium' | 'large'
export const Wrong: Story = { args: { size: 'huge' } };
