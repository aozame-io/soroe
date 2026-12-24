/** @jsxImportSource #jsx */
import {
  Button,
  Choice,
  Fieldset,
  FormField,
  Link,
  Notice,
  PasswordField,
  PasswordStrength,
  Stack,
  TextField,
} from '@soroe/ui/preact';

import { useState, type ReactNode } from '#jsx';

import type { Mistakes } from './form';
import { AuthForm, AuthFrame } from './frame';
import { OtherWaysIn, type OtherWaysInProps } from './providers';
import { Resend } from './resend';
import { strengthOf } from './strength';

/** The way to the sign-in screen, below the card. */
function HaveOne() {
  return (
    <>
      Have an account? <Link href="#sign-in">Sign in</Link>
    </>
  );
}

type NewPasswordFieldProps = { busy?: boolean | undefined; error?: string | undefined };

/** The password of a new account, with how strong it is while it is typed. */
function NewPasswordField({ busy = false, error }: NewPasswordFieldProps) {
  const [password, setPassword] = useState('');
  return (
    <FormField
      label="Password"
      hint={
        <>
          At least 8 characters. A few words in a row are easy to keep and hard to guess.
          <PasswordStrength {...strengthOf(password)} />
        </>
      }
      error={error}
    >
      {(control) => (
        <PasswordField
          {...control}
          name="password"
          autoComplete="new-password"
          readOnly={busy}
          onInput={(event: { currentTarget: { value: string } }) =>
            setPassword(event.currentTarget.value)
          }
        />
      )}
    </FormField>
  );
}

export type SignUpProps = OtherWaysInProps & {
  onSubmit: (values: Record<string, string>) => void;
  error?: ReactNode;
  mistakes?: Mistakes | undefined;
};

/**
 * A new account. An address that already has one is not refused here: the next screen is the same,
 * and the mail says that there is an account. So nobody learns who is a user.
 */
export function SignUp({ onSubmit, busy = false, error, mistakes, ...ways }: SignUpProps) {
  return (
    <AuthFrame title="Create an account" footer={<HaveOne />}>
      <Stack>
        <AuthForm onSubmit={onSubmit} busy={busy} error={error} mistakes={mistakes}>
          <FormField label="Name" error={mistakes?.['name']}>
            {(control) => (
              <TextField {...control} name="name" autoComplete="name" readOnly={busy} />
            )}
          </FormField>
          <FormField label="Email" error={mistakes?.['email']}>
            {(control) => (
              <TextField
                {...control}
                name="email"
                type="email"
                autoComplete="email"
                readOnly={busy}
              />
            )}
          </FormField>
          <NewPasswordField busy={busy} error={mistakes?.['password']} />
          <Fieldset
            legend="Terms"
            hint={
              <span>
                <Link href="#terms">terms</Link> and <Link href="#privacy">privacy policy</Link>
              </span>
            }
            error={mistakes?.['terms']}
          >
            <Choice
              type="checkbox"
              name="terms"
              value="yes"
              aria-invalid={mistakes?.['terms'] === undefined ? undefined : 'true'}
            >
              I agree to both
            </Choice>
          </Fieldset>
          <Button type="submit" tone="primary" busy={busy}>
            Create the account
          </Button>
        </AuthForm>
        <OtherWaysIn {...ways} busy={busy} />
      </Stack>
    </AuthFrame>
  );
}

export type CheckEmailProps = {
  /** The address the mail went to, as the user typed it. */
  email: string;
  onResend: () => void;
};

/** Waiting for the user to press the link in the mail. They can send it again, or fix the address. */
export function CheckEmail({ email, onResend }: CheckEmailProps) {
  return (
    <AuthFrame
      title="Check your email"
      footer={
        <>
          Wrong address? <Link href="#sign-up">Change it</Link>
        </>
      }
    >
      <Stack>
        <div>
          We sent a link to <strong>{email}</strong>. Press it to finish. The link works for 24
          hours.
        </div>
        <div>Nothing there? Look in the spam folder, or send it again.</div>
        <Resend onResend={onResend} wait={60} />
      </Stack>
    </AuthFrame>
  );
}

export type InvitationProps = {
  /** Who invited, and to what. */
  from: string;
  team: string;
  /** The address the invitation went to. It cannot be changed here. */
  email: string;
  onSubmit: (values: Record<string, string>) => void;
  busy?: boolean;
  error?: ReactNode;
  mistakes?: Mistakes | undefined;
  /** The invitation is too old or was taken back. Only its sender can send a new one. */
  expired?: boolean;
};

/** Joining from an invitation: the address is known, so only a name and a password are asked. */
export function Invitation(props: InvitationProps) {
  const { from, team, email, onSubmit, busy = false, error, mistakes, expired = false } = props;
  if (expired)
    return (
      <AuthFrame title="This invitation does not work any more" footer={<HaveOne />}>
        <Notice tone="warning">
          An invitation works for 7 days. Ask its sender for a new one: {from}
        </Notice>
      </AuthFrame>
    );
  return (
    <AuthFrame
      title="Join your team"
      lead={
        <>
          {from} invited you to {team}
        </>
      }
      footer={<HaveOne />}
    >
      <AuthForm onSubmit={onSubmit} busy={busy} error={error} mistakes={mistakes}>
        <FormField label="Email">
          {(control) => (
            <TextField {...control} name="email" autoComplete="username" value={email} readOnly />
          )}
        </FormField>
        <FormField label="Name" error={mistakes?.['name']}>
          {(control) => <TextField {...control} name="name" autoComplete="name" readOnly={busy} />}
        </FormField>
        <NewPasswordField busy={busy} error={mistakes?.['password']} />
        <Button type="submit" tone="primary" busy={busy}>
          Join
        </Button>
      </AuthForm>
    </AuthFrame>
  );
}
