import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';

import { loginErrors, loginSubmits } from '../../../shared/plays';
import { LoginForm } from './LoginForm';

const meta = {
  title: 'Forms/LoginForm',
  component: LoginForm,
  args: { onSubmit: fn() },
} satisfies Meta<typeof LoginForm>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WrongPassword: Story = { args: { error: 'Email or password is incorrect.' } };
export const Submitting: Story = { args: { submitting: true } };
export const ShowsValidationErrors: Story = { play: loginErrors };
export const SubmitsCredentials: Story = { play: loginSubmits };
