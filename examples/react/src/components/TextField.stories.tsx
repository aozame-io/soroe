import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';

import { TextField } from './TextField';

const meta = {
  title: 'Components/Forms/TextField',
  component: TextField,
  args: { label: 'Email', placeholder: 'you@example.com', onChange: fn() },
  argTypes: {
    type: { options: ['text', 'email', 'password'], control: 'inline-radio' },
    maxLength: { control: { type: 'range', min: 5, max: 50, step: 1 } },
  },
} satisfies Meta<typeof TextField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { helperText: 'We never share your email.' },
};

export const WithError: Story = {
  args: { error: 'Please enter a valid email address.', defaultValue: 'not-an-email' },
};

export const WithCounter: Story = {
  args: { label: 'Nickname', placeholder: '', maxLength: 20, type: 'text' },
};

/** Types into the field and checks the counter — see the Interactions panel. */
export const Typing: Story = {
  args: { label: 'Nickname', maxLength: 10, placeholder: '' },
  play: async ({ canvas, userEvent, args, step }) => {
    await step('type "hello"', async () => {
      await userEvent.type(canvas.getByLabelText('Nickname'), 'hello');
    });
    await step('counter shows 5/10', async () => {
      await expect(await canvas.findByText('(5/10)')).toBeInTheDocument();
      await expect(args.onChange).toHaveBeenLastCalledWith('hello');
    });
  },
};

/**
 * `mount` in play: the setup before `mount()` runs first (here, a default value), then the field is
 * rendered. `afterEach` checks what play left behind.
 */
export const Prefilled: Story = {
  args: { label: 'Nickname', placeholder: '' },
  play: async ({ mount, args }) => {
    args.defaultValue = 'web';
    const canvas = await mount();
    await expect(canvas.getByLabelText('Nickname')).toHaveValue('web');
  },
  afterEach: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('input')).toHaveValue('web');
  },
};
