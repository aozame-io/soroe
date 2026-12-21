import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';

import { LoginForm } from './LoginForm';

const meta = {
  title: 'Patterns/LoginForm',
  component: LoginForm,
  args: { onSubmit: fn() },
  // Visual tests: also screenshot a phone-sized viewport (soroe test --visual)
  parameters: {
    visual: {
      viewports: [
        { width: 375, height: 667 },
        { width: 1024, height: 768 },
      ],
    },
  },
  decorators: [
    (Story) => (
      <div style={{ width: 340 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof LoginForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const InvalidSubmit: Story = {
  play: async ({ canvas, userEvent, args, step }) => {
    await step('submit empty form', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));
    });
    await step('shows validation error', async () => {
      await expect(await canvas.findByText('Enter a valid email')).toBeInTheDocument();
      await expect(args.onSubmit).not.toHaveBeenCalled();
    });
  },
};

/** Written like a Storybook interaction test (`storybook/test` → `@soroe/soroe/test`). */
export const ValidSubmit: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByLabelText('Email'), 'ada@example.com');
    await userEvent.type(canvas.getByLabelText('Password'), 'secret');
    await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));
    await expect(args.onSubmit).toHaveBeenCalledWith({
      email: 'ada@example.com',
      password: 'secret',
    });
  },
};
