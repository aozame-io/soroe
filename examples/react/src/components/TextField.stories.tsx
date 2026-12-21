import type { Meta, StoryObj } from 'web-catalog';
import { fn } from 'web-catalog';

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
    const input = canvasElement.querySelector('input')!;
    await step('type "hello"', async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
      for (const ch of 'hello') {
        setter.call(input, input.value + ch);
        input.dispatchEvent(new Event('input', { bubbles: true }));
        await new Promise((r) => setTimeout(r, 60));
      }
    });
    await step('counter shows 5/10', async () => {
      const text = canvasElement.querySelector('small')!.textContent ?? '';
      if (!text.includes('5/10')) throw new Error(`Expected counter 5/10, got "${text}"`);
    });
  },
};
