/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';

import { inEnglish } from '../language';
import { nothing, PROVIDERS } from './data';
import { Flow } from './flow';
import { TooManyTries as Paused } from './sessions';
import { SignIn, type SignInProps } from './signIn';

/**
 * Screens to copy: they are made of Soroe UI's components only, without any CSS, and do not sign
 * anyone in. The source is in `packages/ui-catalog/stories/auth/`.
 *
 * - `autoComplete` is `username` and `current-password`, so a password manager fills them in, and
 *   nothing stops pasting (WCAG 3.3.8)
 * - A wrong address and a wrong password get the same sentence. Nobody learns from it who has an
 *   account
 * - While it is sent the fields can be read but not changed, and the button turns
 * - The drawings of other services are the app's to pass in. None comes with Soroe UI
 */
const meta: Meta<SignInProps> = {
  title: 'Examples/Sign in/Sign in',
  component: SignIn,
  args: { onSubmit: nothing },
};
export default meta;

type Story = StoryObj<SignInProps>;

export const Default: Story = {};

/** Other services and a passkey below the form. */
export const OtherWays: Story = {
  args: { providers: PROVIDERS, onProvider: nothing, onPasskey: nothing },
};

/** What was left out is said below each field, and the first of them has the focus. */
export const Mistakes: Story = {
  args: { mistakes: { email: 'Type your email address.', password: 'Type your password.' } },
  play: inEnglish(async ({ canvas }) => {
    const email = canvas.getByLabelText('Email');
    await expect(email).toHaveFocus();
    await expect(email).toHaveAccessibleDescription('Type your email address.');
  }),
};

/** The server said no. Which of the two was wrong is not said. */
export const SignInFailed: Story = {
  args: { email: 'aoi@example.com', error: 'The email or the password is not right.' },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent('The email or the password');
    await expect(canvas.getByLabelText('Email')).toHaveValue('aoi@example.com');
  }),
};

export const Sending: Story = {
  args: { email: 'aoi@example.com', busy: true, providers: PROVIDERS },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Sign in' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    await expect(canvas.getByLabelText('Email')).toHaveAttribute('readonly');
  }),
};

/** After too many wrong tries: how long to wait, and the way that needs no waiting. */
export const TooManyTries: Story = {
  render: () => (
    <Paused>To keep the account safe, signing in is paused. Try again in 15 minutes.</Paused>
  ),
};

/**
 * All the screens joined, with a server that is made up. Sign in as `aoi@example.com` with the
 * password `correct horse`, then type the code `123456`.
 */
export const TryIt: Story = {
  render: () => <Flow />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Email'), 'aoi@example.com');
    await userEvent.type(canvas.getByLabelText('Password'), 'wrong');
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
    await expect(await canvas.findByRole('alert')).toHaveTextContent('not right');
    const password = canvas.getByLabelText('Password');
    await userEvent.clear(password);
    await userEvent.type(password, 'correct horse');
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
    const code = await canvas.findByRole('textbox', { name: 'Verification code' });
    await expect(code).toHaveAttribute('autocomplete', 'one-time-code');
    await userEvent.click(code);
    await userEvent.paste('123456');
    await userEvent.click(canvas.getByRole('button', { name: 'Verify' }));
    await expect(await canvas.findByRole('heading', { name: 'Choose a team' })).toBeVisible();
  }),
};
