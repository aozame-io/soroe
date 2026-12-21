import { assert, find, fn, type, waitFor, type Meta, type StoryObj } from 'web-catalog';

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
  play: async ({ canvasElement, step }) => {
    const input = find(canvasElement, 'input', HTMLInputElement);
    await step('type "hello"', async () => {
      await type(input, 'hello', { delay: 60 });
    });
    await step('counter shows 5/10', async () => {
      await waitFor(() => {
        const text = find(canvasElement, 'small').textContent;
        assert(text.includes('5/10'), `Expected counter 5/10, got "${text}"`);
      });
    });
  },
};
