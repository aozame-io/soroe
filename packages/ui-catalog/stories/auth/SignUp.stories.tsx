/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { Link } from '@soroe/ui/preact';

import { nothing, PROVIDERS } from './data';
import { FirstSetup } from './firstSetup';
import { CheckEmail, Invitation, SignUp, type SignUpProps } from './signUp';
import { CodeStep } from './twoSteps';

/**
 * A new account, from the form to the first questions: sign up, wait for the mail or type its
 * code, join from an invitation, and the first setup.
 *
 * - An address that already has an account is not refused in the form. The next screen is the
 *   same, and the mail says so
 * - `autoComplete` is `name`, `email` and `new-password`
 * - The terms are a checkbox the user ticks, never one that is ticked already
 */
const meta: Meta<SignUpProps> = {
  title: 'Examples/Sign in/Sign up',
  component: SignUp,
  args: { onSubmit: nothing },
};
export default meta;

type Story = StoryObj<SignUpProps>;

export const Default: Story = {};

export const OtherWays: Story = { args: { providers: PROVIDERS.slice(0, 2), onProvider: nothing } };

export const Mistakes: Story = {
  args: {
    mistakes: {
      email: 'This does not look like an email address. Check it for a typing mistake.',
      password: 'Use at least 8 characters.',
      terms: 'Agree to the terms to go on.',
    },
  },
};

/** Waiting for the link in the mail to be pressed. */
export const CheckYourEmail: Story = {
  render: () => <CheckEmail email="aoi@example.com" onResend={nothing} />,
};

/** Or a code from the mail, typed here: for apps where the mail is read on another device. */
export const EmailCode: Story = {
  render: () => (
    <CodeStep
      from="email"
      title="Check your email"
      footer={
        <>
          Wrong address? <Link href="#sign-up">Change it</Link>
        </>
      }
      sentTo="aoi@example.com"
      onSubmit={nothing}
      onResend={nothing}
    />
  ),
};

export const Invited: Story = {
  render: () => (
    <Invitation from="Ben Okafor" team="Example App" email="aoi@example.com" onSubmit={nothing} />
  ),
};

export const InvitationExpired: Story = {
  render: () => (
    <Invitation
      from="Ben Okafor"
      team="Example App"
      email="aoi@example.com"
      onSubmit={nothing}
      expired
    />
  ),
};

export const FirstQuestions: Story = {
  render: () => <FirstSetup step="profile" onSubmit={nothing} onSkip={nothing} />,
};

export const FirstQuestionsTeam: Story = {
  render: () => <FirstSetup step="team" onSubmit={nothing} onSkip={nothing} />,
};
