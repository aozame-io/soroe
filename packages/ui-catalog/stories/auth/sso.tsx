/** @jsxImportSource #jsx */
import { BuildingIcon } from '@soroe/icons';
import {
  Button,
  ButtonLink,
  Code,
  Disclosure,
  FormField,
  Link,
  Notice,
  Spinner,
  Stack,
  TextField,
} from '@soroe/ui/preact';

import type { ReactNode } from '#jsx';

import type { Mistakes } from './form';
import { AuthForm, AuthFrame } from './frame';

/** The way to the other ways in, below the card. */
function Back() {
  return <Link href="#sign-in">Sign in another way</Link>;
}

export type SsoAskProps = {
  onSubmit: (values: Record<string, string>) => void;
  busy?: boolean;
  /** No company uses that address. Say so: which companies are customers is not a secret of a user. */
  error?: ReactNode;
  mistakes?: Mistakes | undefined;
};

/** Single sign-on, asked for by name: the work address tells which company's page to go to. */
export function SsoAsk({ onSubmit, busy = false, error, mistakes }: SsoAskProps) {
  return (
    <AuthFrame
      title="Sign in with your company"
      lead="Type your work address. We take you to your company's sign-in page."
      footer={<Back />}
    >
      <AuthForm onSubmit={onSubmit} busy={busy} error={error} mistakes={mistakes}>
        <FormField label="Work email" error={mistakes?.['email']}>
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
          <BuildingIcon />
          Continue
        </Button>
      </AuthForm>
    </AuthFrame>
  );
}

export type SsoRequiredProps = {
  /** The company that asks for it. */
  company: string;
  /** Where its sign-in page is. A link, so that it also works when scripts are slow or off. */
  href: string;
};

/**
 * The address belongs to a company that only lets its people in through its own page. There is no
 * password field to try: the one way on is the button.
 */
export function SsoRequired({ company, href }: SsoRequiredProps) {
  return (
    <AuthFrame title="Sign in" footer={<Link href="#sign-in">Use another address</Link>}>
      <Stack>
        <Notice title="Your company signs you in">
          {company} asks its people to sign in through its own page. A password does not work for
          this address.
        </Notice>
        <ButtonLink href={href} tone="primary">
          <BuildingIcon />
          Continue to the company sign-in
        </ButtonLink>
      </Stack>
    </AuthFrame>
  );
}

/** On the way to the company's page. A link is there too, in case the browser does not go. */
export function SsoLeaving({ href }: Pick<SsoRequiredProps, 'href'>) {
  return (
    <AuthFrame title="Taking you to your company">
      <Stack>
        <div>
          <Spinner /> Opening your company's sign-in page…
        </div>
        <div>
          Nothing happens? <Link href={href}>Open it yourself</Link>
        </div>
      </Stack>
    </AuthFrame>
  );
}

export type SsoFailedProps = {
  /** What the user can do about it, in a sentence. */
  children: ReactNode;
  /** What the company's page answered, for the person who looks after it. */
  code?: string;
  /** The way back to that page. */
  href: string;
};

/**
 * Back from the company's page without being signed in. The user mostly cannot fix it: say whom to
 * ask, and keep the answer of that page for them to pass on.
 */
export function SsoFailed({ children, code, href }: SsoFailedProps) {
  return (
    <AuthFrame title="Sign in" footer={<Back />}>
      <Stack>
        <Notice tone="danger" title="Your company's page did not sign you in" alert>
          {children}
        </Notice>
        <ButtonLink href={href} tone="primary">
          Try again
        </ButtonLink>
        {code === undefined ? null : (
          <Disclosure title="Details for your administrator">
            <Code>{code}</Code>
          </Disclosure>
        )}
      </Stack>
    </AuthFrame>
  );
}
