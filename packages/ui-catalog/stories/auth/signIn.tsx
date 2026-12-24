/** @jsxImportSource #jsx */
import { Button, Choice, FormField, Link, PasswordField, Stack, TextField } from '@soroe/ui/preact';

import type { ReactNode } from '#jsx';

import type { Mistakes } from './form';
import { AuthForm, AuthFrame } from './frame';
import { OtherWaysIn, type OtherWaysInProps } from './providers';

export type SignInProps = OtherWaysInProps & {
  onSubmit: (values: Record<string, string>) => void;
  /**
   * What the server said. One sentence for a wrong address and a wrong password alike, so that
   * nobody learns from it which addresses have an account.
   */
  error?: ReactNode;
  mistakes?: Mistakes | undefined;
  /** The address to start with: after signing out, or from a link. */
  email?: string;
};

/**
 * An address and a password. `autoComplete` lets a password manager fill both in, and nothing
 * stops pasting. The other ways in are below.
 */
export function SignIn({ onSubmit, busy = false, error, mistakes, email, ...ways }: SignInProps) {
  return (
    <AuthFrame
      title="Sign in"
      footer={
        <>
          New here? <Link href="#sign-up">Create an account</Link>
        </>
      }
    >
      <Stack>
        <AuthForm onSubmit={onSubmit} busy={busy} error={error} mistakes={mistakes}>
          <FormField label="Email" error={mistakes?.['email']}>
            {(control) => (
              <TextField
                {...control}
                name="email"
                type="email"
                autoComplete="username"
                defaultValue={email}
                readOnly={busy}
              />
            )}
          </FormField>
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
          <Stack row align="between">
            <Choice type="checkbox" name="remember" value="yes">
              Keep me signed in
            </Choice>
            <Link href="#forgot">Forgot your password?</Link>
          </Stack>
          <Button type="submit" tone="primary" busy={busy}>
            Sign in
          </Button>
        </AuthForm>
        <OtherWaysIn {...ways} busy={busy} />
      </Stack>
    </AuthFrame>
  );
}

export type EmailFirstProps = OtherWaysInProps & {
  onSubmit: (values: Record<string, string>) => void;
  error?: ReactNode;
  mistakes?: Mistakes | undefined;
};

/**
 * Only the address first. The server then knows where to go on: to the password, or to the sign-in
 * page of the company that owns the address. The hidden password field is for password managers,
 * which fill in both at once where they can.
 */
export function EmailFirst({ onSubmit, busy = false, error, mistakes, ...ways }: EmailFirstProps) {
  return (
    <AuthFrame
      title="Sign in"
      footer={
        <>
          New here? <Link href="#sign-up">Create an account</Link>
        </>
      }
    >
      <Stack>
        <AuthForm onSubmit={onSubmit} busy={busy} error={error} mistakes={mistakes}>
          <FormField
            label="Email"
            hint="With a work address, we take you to your company's sign-in page."
            error={mistakes?.['email']}
          >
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
            Continue
          </Button>
        </AuthForm>
        <OtherWaysIn {...ways} busy={busy} />
      </Stack>
    </AuthFrame>
  );
}
