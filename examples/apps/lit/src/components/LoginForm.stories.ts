import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';
import { html } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';

import { loginErrors, loginSubmits } from '../../../shared/plays';
import './LoginForm';

type Args = {
  error?: string;
  submitting?: boolean;
  onSubmit: (v: { email: string; password: string }) => void;
};

const meta = {
  title: 'Forms/LoginForm',
  component: 'ui-login-form',
  args: { onSubmit: fn() },
  render: (a) =>
    html`<ui-login-form
      error=${ifDefined(a.error)}
      ?submitting=${a.submitting ?? false}
      @ui-submit=${(e: CustomEvent<{ email: string; password: string }>) => a.onSubmit(e.detail)}
    ></ui-login-form>`,
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {};
export const WrongPassword: Story = { args: { error: 'Email or password is incorrect.' } };
export const Submitting: Story = { args: { submitting: true } };
export const ShowsValidationErrors: Story = { play: loginErrors };
export const SubmitsCredentials: Story = { play: loginSubmits };
