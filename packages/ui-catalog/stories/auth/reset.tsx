/** @jsxImportSource #jsx */
import {
  Button,
  ButtonLink,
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
import { Resend } from './resend';
import { strengthOf } from './strength';

/** The way back, below the card. */
function Back() {
  return <Link href="#sign-in">Back to sign in</Link>;
}

export type ResetAskProps = {
  onSubmit: (values: Record<string, string>) => void;
  busy?: boolean;
  error?: ReactNode;
  mistakes?: Mistakes | undefined;
  /** The link the user came with does not work any more: said above the form. */
  expired?: boolean;
};

/** Asks for the address to send the link to. Also where a link that no longer works leads. */
export function ResetAsk({
  onSubmit,
  busy = false,
  error,
  mistakes,
  expired = false,
}: ResetAskProps) {
  return (
    <AuthFrame
      title="Reset your password"
      lead="Type your address, and we send you a link to choose a new password."
      footer={<Back />}
    >
      <Stack>
        {expired ? (
          <Notice tone="warning" title="This link does not work any more">
            A link works once, and for 1 hour. Ask for a new one here.
          </Notice>
        ) : null}
        <AuthForm onSubmit={onSubmit} busy={busy} error={error} mistakes={mistakes}>
          <FormField label="Email" error={mistakes?.['email']}>
            {(control) => (
              <TextField
                {...control}
                name="email"
                type="email"
                autoComplete="username"
                readOnly={busy}
              />
            )}
          </FormField>
          <Button type="submit" tone="primary" busy={busy}>
            Send the link
          </Button>
        </AuthForm>
      </Stack>
    </AuthFrame>
  );
}

/**
 * After asking. The sentence is the same whether the address has an account or not: else anyone
 * could find out who is a user by asking.
 */
export function ResetSent({ onResend }: { onResend: () => void }) {
  return (
    <AuthFrame title="Check your email" footer={<Back />}>
      <Stack>
        <div>
          If an account uses this address, we have sent a link to it. The link works for 1 hour.
        </div>
        <div>Nothing there? Look in the spam folder, or send it again.</div>
        <Resend onResend={onResend} wait={60} />
      </Stack>
    </AuthFrame>
  );
}

export type NewPasswordProps = {
  /** Whose password it is. Shown, and given to the password manager as the user name. */
  email: string;
  onSubmit: (values: Record<string, string>) => void;
  busy?: boolean;
  error?: ReactNode;
  mistakes?: Mistakes | undefined;
};

/**
 * The new password, typed once: the button in the field shows it, so a second field to type it
 * again is not needed. The address is in the form for the password manager, which saves the new
 * password under it.
 */
export function NewPassword({ email, onSubmit, busy = false, error, mistakes }: NewPasswordProps) {
  const [password, setPassword] = useState('');
  return (
    <AuthFrame title="Choose a new password">
      <AuthForm onSubmit={onSubmit} busy={busy} error={error} mistakes={mistakes}>
        <FormField label="Email">
          {(control) => (
            <TextField {...control} name="email" autoComplete="username" value={email} readOnly />
          )}
        </FormField>
        <FormField
          label="New password"
          hint={
            <>
              At least 8 characters. A few words in a row are easy to keep and hard to guess.
              <PasswordStrength {...strengthOf(password)} />
            </>
          }
          error={mistakes?.['password']}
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
        <Button type="submit" tone="primary" busy={busy}>
          Save the password
        </Button>
      </AuthForm>
    </AuthFrame>
  );
}

/** It is saved. Other devices are signed out, which the user should know. */
export function ResetDone() {
  return (
    <AuthFrame title="Your password is changed">
      <Stack>
        <div>You are signed out on all other devices. Sign in with the new password.</div>
        <ButtonLink href="#sign-in" tone="primary">
          Sign in
        </ButtonLink>
      </Stack>
    </AuthFrame>
  );
}
