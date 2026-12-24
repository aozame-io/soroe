/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';

import { inEnglish } from '../language';
import { nothing } from './data';
import { BackupCodeStep, CodeStep, OtherWays, PasskeyStep, type CodeStepProps } from './twoSteps';

/**
 * The second step of signing in, for every way an account can have: a code from an app, a code by
 * text message or email, a passkey or a security key, and a backup code.
 *
 * - The code is one field with `autoComplete="one-time-code"`: the phone offers the code from the
 *   message, and it can be pasted. Nothing has to be remembered or typed over (WCAG 3.3.8)
 * - Every screen has a way to another one, and that one a way back into the account
 * - "Do not ask again on this device" is off until the user turns it on
 * - Turning two-step verification on, with the QR code and the backup codes, is a settings screen
 */
const meta: Meta<CodeStepProps> = {
  title: 'Examples/Sign in/Two-step verification',
  component: CodeStep,
  args: { from: 'app', onSubmit: nothing },
};
export default meta;

type Story = StoryObj<CodeStepProps>;

/** A code from an authenticator app. */
export const Default: Story = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    const code = canvas.getByRole('textbox', { name: 'Verification code' });
    await expect(code).toHaveAttribute('autocomplete', 'one-time-code');
    await userEvent.click(code);
    await userEvent.paste('123456');
    await expect(code).toHaveValue('123456');
    await expect(canvas.getByRole('checkbox')).not.toBeChecked();
  }),
};

/** Sent by text message: where it went, with most of the number hidden, and a button to send another. */
export const TextMessage: Story = {
  args: { from: 'sms', sentTo: '•••• 5678', onResend: nothing },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Send it again' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  }),
};

export const Email: Story = {
  args: { from: 'email', sentTo: 'a•••@example.com', onResend: nothing },
};

/** The code was wrong or too old. The field is empty again and has the focus. */
export const WrongCode: Story = {
  args: { mistakes: { code: 'That code is not right. Try the newest one.' } },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Verification code' })).toHaveFocus();
  }),
};

export const Sending: Story = { args: { busy: true } };

export const Passkey: Story = { render: () => <PasskeyStep onStart={nothing} /> };

/** The browser's window was closed, or the key belongs to no way of this account. */
export const PasskeyFailed: Story = {
  render: () => (
    <PasskeyStep onStart={nothing} error="That did not work. Try again, or use another way." />
  ),
};

export const BackupCode: Story = { render: () => <BackupCodeStep onSubmit={nothing} /> };

/** Only the ways this account has set up. */
export const ChooseAWay: Story = {
  render: () => <OtherWays ways={['passkey', 'app', 'sms', 'backup']} onChoose={nothing} />,
};
