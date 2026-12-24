/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { AppLayout, Heading } from '@soroe/ui/preact';

import { inEnglish } from '../language';
import {
  AccountMenu,
  ChooseAccount,
  ChooseOrganization,
  RemoveAccounts,
  type ChooseAccountProps,
} from './accounts';
import { ACCOUNTS, nothing, ORGANIZATIONS } from './data';
import { SignedOut, SignInAgain, Suspended } from './sessions';

/**
 * More than one account on a device, and what happens to a session: choose an account, take one
 * off the list, switch while signed in, choose a team, sign in again, signed out, on hold.
 *
 * - The address in the list is mostly hidden. On a computer that others use, the next person
 *   should not read who was here. Where devices are shared as a rule, keep no list
 * - Each row has one button, named with the person: "Continue Aoi Tanaka". It says "Sign in"
 *   where the account is signed out on this device
 * - Signing in again asks only for the password, and says that the work is kept
 */
const meta: Meta<ChooseAccountProps> = {
  title: 'Examples/Sign in/Accounts and sessions',
  component: ChooseAccount,
  args: { accounts: ACCOUNTS, onChoose: nothing, onOther: nothing, onEdit: nothing },
};
export default meta;

type Story = StoryObj<ChooseAccountProps>;

export const Default: Story = {
  play: inEnglish(async ({ canvas }) => {
    // Still signed in here, and signed out: the button says which
    await expect(canvas.getByRole('button', { name: 'Continue Aoi Tanaka' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Sign in Aoi Tanaka' })).toBeVisible();
    await expect(canvas.getByText(/a•••@example\.com/u)).toBeVisible();
  }),
};

export const RemoveFromDevice: Story = {
  render: () => <RemoveAccounts accounts={ACCOUNTS} onRemove={nothing} onDone={nothing} />,
};

/** In the app: the menu of the account in the bar goes to another one without signing out. */
export const Switch: Story = {
  render: () => {
    const [current, ...others] = ACCOUNTS;
    if (current === undefined) return null;
    return (
      <AppLayout
        title="Example App"
        actions={
          <AccountMenu
            current={current}
            others={others.slice(1)}
            onSwitch={nothing}
            onAdd={nothing}
            onSignOut={nothing}
            onSignOutAll={nothing}
          />
        }
      >
        <Heading level={1}>Orders</Heading>
      </AppLayout>
    );
  },
};

export const ChooseATeam: Story = {
  render: () => <ChooseOrganization organizations={ORGANIZATIONS} onChoose={nothing} />,
};

/** Signed out after a while away. */
export const SignInOnceMore: Story = {
  render: () => <SignInAgain name="Aoi Tanaka" email="aoi@example.com" onSubmit={nothing} />,
};

export const SignedOutNow: Story = { render: () => <SignedOut /> };

export const OnHold: Story = {
  render: () => (
    <Suspended help="#support" onSignOut={nothing}>
      We stopped this account on 20 December, because a payment did not go through. Nothing is
      deleted.
    </Suspended>
  ),
};
