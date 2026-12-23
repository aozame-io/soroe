import { fn, type Meta, type StoryObj } from '@soroe/soroe';
import { expect, userEvent, within } from '@soroe/soroe/test';
import { h } from 'vue';

import AppButton from './AppButton.vue';

type Args = {
  variant: 'primary' | 'secondary';
  disabled: boolean;
  default: string;
  onClick: (event: MouseEvent) => void;
};

const meta: Meta<Args> = {
  component: AppButton,
  args: { variant: 'primary', disabled: false, default: 'Save', onClick: fn() },
};
export default meta;

type Story = StoryObj<Args>;

export const Primary: Story = {};
export const WithRender: Story = {
  render: (args) => h(AppButton, { variant: args.variant }, () => args.default),
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button'));
    await expect(args.onClick).toHaveBeenCalled();
  },
};

// @ts-expect-error -- `variant` only accepts 'primary' | 'secondary'
export const Wrong: Story = { args: { variant: 'danger' } };
