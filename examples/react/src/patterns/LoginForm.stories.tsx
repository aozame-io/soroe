import { assert, find, fn, waitFor, type Meta, type StoryObj } from 'web-catalog';

import { LoginForm } from './LoginForm';

const meta = {
  title: 'Patterns/LoginForm',
  component: LoginForm,
  args: { onSubmit: fn() },
  // Visual tests: also screenshot a phone-sized viewport (web-catalog test --visual)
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
  play: async ({ canvasElement, step }) => {
    await step('submit empty form', () => {
      find(canvasElement, 'form', HTMLFormElement).requestSubmit();
    });
    await step('shows validation error', async () => {
      await waitFor(() => {
        assert(
          canvasElement.textContent.includes('Enter a valid email'),
          'validation message missing',
        );
      });
    });
  },
};
