import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';

import { fieldTypes } from '../../../shared/plays';
import { TextField } from './TextField';

const meta = {
  title: 'Components/TextField',
  component: TextField,
  args: { label: 'Email', placeholder: 'you@shop.dev', onInput: fn() },
  argTypes: { type: { control: 'select', options: ['text', 'email', 'password'] } },
} satisfies Meta<typeof TextField>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithHint: Story = { args: { hint: 'We never share your email.' } };
export const WithError: Story = { args: { value: 'aiko@', error: 'Enter a valid email address' } };
export const Password: Story = {
  args: { label: 'Password', type: 'password', placeholder: undefined },
};
export const Typing: Story = { play: fieldTypes };
