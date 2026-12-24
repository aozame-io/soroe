/** @jsxImportSource #jsx */
import {
  Avatar,
  Button,
  ButtonLink,
  FormField,
  Link,
  Muted,
  Notice,
  PasswordField,
  Stack,
} from '@soroe/ui/preact';

import type { ReactNode } from '#jsx';

import type { Mistakes } from './form';
import { AuthForm, AuthFrame } from './frame';

export type SignInAgainProps = {
  name: string;
  email: string;
  onSubmit: (values: Record<string, string>) => void;
  busy?: boolean;
  error?: ReactNode;
  mistakes?: Mistakes | undefined;
};

/**
 * Signed out after a while away, or before something that needs care. Who it is is known, so only
 * the password is asked; what the user was doing should still be there afterwards, and the screen
 * says so.
 */
export function SignInAgain({
  name,
  email,
  onSubmit,
  busy = false,
  error,
  mistakes,
}: SignInAgainProps) {
  return (
    <AuthFrame
      title="Sign in again"
      footer={
        <>
          Not you? <Link href="#choose">Use another account</Link>
        </>
      }
    >
      <Stack>
        <Notice>You were away for a while, so we signed you out. Your work is kept.</Notice>
        <Stack row gap="m">
          <Avatar name={name} isNamed />
          <Stack gap="s">
            <strong>{name}</strong>
            <Muted>{email}</Muted>
          </Stack>
        </Stack>
        <AuthForm onSubmit={onSubmit} busy={busy} error={error} mistakes={mistakes}>
          {/* For the password manager, which has to know whose password it is */}
          <input type="hidden" name="email" autoComplete="username" value={email} />
          <FormField label="Password" error={mistakes?.['password']}>
            {(control) => (
              <PasswordField
                {...control}
                name="password"
                autoComplete="current-password"
                readOnly={busy}
              />
            )}
          </FormField>
          <Button type="submit" tone="primary" busy={busy}>
            Sign in
          </Button>
          <Link href="#forgot">Forgot your password?</Link>
        </AuthForm>
      </Stack>
    </AuthFrame>
  );
}

/** After signing out. On a computer others use, the tab has to go as well. */
export function SignedOut() {
  return (
    <AuthFrame title="You are signed out">
      <Stack>
        <div>On a shared computer, close this window too.</div>
        <ButtonLink href="#sign-in" tone="primary">
          Sign in again
        </ButtonLink>
      </Stack>
    </AuthFrame>
  );
}

export type SuspendedProps = {
  /** Why, as far as it may be said, and until when. */
  children: ReactNode;
  /** Where to ask about it. */
  help: string;
  onSignOut: () => void;
};

/**
 * The password was right, and the account may not be used. Shown only after a full sign-in: before
 * it, the answer would tell a stranger that the account exists.
 */
export function Suspended({ children, help, onSignOut }: SuspendedProps) {
  return (
    <AuthFrame title="Your account is on hold">
      <Stack>
        <Notice tone="warning">{children}</Notice>
        <ButtonLink href={help} tone="primary">
          Contact support
        </ButtonLink>
        <Button onClick={onSignOut}>Sign out</Button>
      </Stack>
    </AuthFrame>
  );
}

export type LockedProps = {
  /** Why, and how long it is until the next try. */
  children: ReactNode;
};

/** Too many wrong tries. It says how long to wait, and offers the way that does not need to. */
export function TooManyTries({ children }: LockedProps) {
  return (
    <AuthFrame title="Sign in" footer={<Link href="#sign-in">Back to sign in</Link>}>
      <Stack>
        <Notice tone="warning" title="Too many tries" alert>
          {children}
        </Notice>
        <ButtonLink href="#forgot">Reset your password</ButtonLink>
      </Stack>
    </AuthFrame>
  );
}
