import type { Meta, StoryObj } from 'web-catalog';
import { fn } from 'web-catalog';

import { LoginForm } from './LoginForm';

const meta = {
  title: 'Patterns/LoginForm',
  component: LoginForm,
  args: { onSubmit: fn() },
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
  play: async ({ canvasElement, step }) => {
    await step('submit empty form', async () => {
      canvasElement.querySelector('form')!.requestSubmit();
      await new Promise((r) => setTimeout(r, 50));
    });
    await step('shows validation error', async () => {
      if (!canvasElement.textContent?.includes('Enter a valid email'))
        throw new Error('validation message missing');
    });
  },
};
