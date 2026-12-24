/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';

import { nothing, PROVIDERS } from './data';
import { EmailFirst } from './signIn';
import { SsoAsk, SsoFailed, SsoLeaving, SsoRequired, type SsoAskProps } from './sso';

/**
 * Signing in through a company's own page (single sign-on): from the work address to that page,
 * and back.
 *
 * - The address alone tells where to go, so it is asked first
 * - Where a company allows only its own page, there is no password field to try
 * - When that page sends the user back without signing them in, the user mostly cannot fix it. The
 *   screen says whom to ask, and keeps the answer of that page for them
 */
const meta: Meta<SsoAskProps> = {
  title: 'Examples/Sign in/Company sign-in',
  component: SsoAsk,
  args: { onSubmit: nothing },
};
export default meta;

type Story = StoryObj<SsoAskProps>;

export const Default: Story = {};

/** Asking only for the address first. The server then goes on to the password or to the company. */
export const EmailFirstOfAll: Story = {
  render: () => <EmailFirst onSubmit={nothing} providers={PROVIDERS.slice(0, 2)} />,
};

export const UnknownCompany: Story = {
  args: {
    error: 'No company signs in with this address. Check it, or sign in another way.',
  },
};

/** The address belongs to a company that only lets its people in through its own page. */
export const OnlyThroughCompany: Story = {
  render: () => <SsoRequired company="Example Corp" href="#company" />,
};

export const Leaving: Story = {
  render: () => <SsoLeaving href="#company" />,
};

export const CameBackRefused: Story = {
  render: () => (
    <SsoFailed href="#company" code="access_denied: user is not assigned to this application">
      Your company has not given you this app. Ask the person who looks after your accounts.
    </SsoFailed>
  ),
};
