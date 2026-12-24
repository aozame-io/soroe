/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';

import { inEnglish } from '../language';
import { nothing } from './data';
import { NewPassword, ResetAsk, ResetDone, ResetSent, type ResetAskProps } from './reset';

/**
 * Resetting a password, from asking to the end: ask, the mail is sent, choose a new one, done, and
 * a link that does not work any more.
 *
 * - "The mail is sent" says the same for every address. Else anyone could find out who is a user
 * - The new password is typed once. The button in the field shows it
 * - Its field is `new-password`, and the address is in the form as `username`: a password manager
 *   offers to make one, and saves it under the right account
 * - The rule is a length, said before a mistake. How strong it is shows while it is typed
 */
const meta: Meta<ResetAskProps> = {
  title: 'Examples/Sign in/Password reset',
  component: ResetAsk,
  args: { onSubmit: nothing },
};
export default meta;

type Story = StoryObj<ResetAskProps>;

export const Default: Story = {};

export const Sent: Story = { render: () => <ResetSent onResend={nothing} /> };

export const NewOne: Story = {
  render: () => <NewPassword email="aoi@example.com" onSubmit={nothing} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const field = canvas.getByLabelText('New password');
    await expect(field).toHaveAttribute('autocomplete', 'new-password');
    await userEvent.type(field, 'abc');
    await expect(await canvas.findByText(/Too easy to guess/u)).toBeVisible();
    await userEvent.type(field, ' correct horse battery');
    await expect(await canvas.findByText('Strong.')).toBeVisible();
    await expect(canvas.getByLabelText('Email')).toHaveAttribute('autocomplete', 'username');
  }),
};

/** The server refused it: too short, or one that is known from a leak. */
export const NewOneRefused: Story = {
  render: () => (
    <NewPassword
      email="aoi@example.com"
      onSubmit={nothing}
      mistakes={{ password: 'This password is known from a leak. Choose another one.' }}
    />
  ),
};

export const Done: Story = { render: () => <ResetDone /> };

/** The link was used before, or is older than an hour: said above the form that asks for a new one. */
export const LinkExpired: Story = { args: { expired: true } };
