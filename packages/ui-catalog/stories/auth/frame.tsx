/** @jsxImportSource #jsx */
import { AppLayout, Avatar, Card, Heading, Muted, Notice, Stack } from '@soroe/ui/preact';

import { useEffect, useRef, type ReactNode } from '#jsx';

import { valuesOf, type Mistakes, type Sent } from './form';

export type AuthFrameProps = {
  /** What this screen is for, as the one heading of the page. */
  title: string;
  /** A sentence below it: what to do, or who is signing in. */
  lead?: ReactNode;
  /** Your logo. The sample draws the letters of a name. */
  logo?: ReactNode;
  /** Below the card: the way to the other screen, such as `New here? Create an account`. */
  footer?: ReactNode;
  children: ReactNode;
};

/** The page of every screen here: one narrow card in the middle, also on a phone. */
export function AuthFrame({ title, lead, logo, footer, children }: AuthFrameProps) {
  return (
    <AppLayout width="s" center>
      <Stack gap="xl">
        <Stack gap="m">
          <Stack row>{logo ?? <Avatar square name="Example App" isNamed />}</Stack>
          <Heading level={1}>{title}</Heading>
          {lead === undefined ? null : <Muted>{lead}</Muted>}
        </Stack>
        <Card>{children}</Card>
        {footer === undefined ? null : <div>{footer}</div>}
      </Stack>
    </AppLayout>
  );
}

export type AuthFormProps = {
  /** Called with the fields by `name`. Not called again while `busy`. */
  onSubmit: (values: Record<string, string>) => void;
  /** It is being sent: the fields can be read but not changed, and the button turns. */
  busy?: boolean | undefined;
  /** What went wrong with all of it, from the server: read out at once. */
  error?: ReactNode;
  /** What is wrong with single fields. The first of them gets the focus. */
  mistakes?: Mistakes | undefined;
  children: ReactNode;
};

/**
 * The form of a screen. The browser's own bubbles are off (`noValidate`): the messages are the
 * app's, below each field, and stay while the user corrects them.
 */
export function AuthForm({ onSubmit, busy = false, error, mistakes, children }: AuthFormProps) {
  const formRef = useRef<HTMLFormElement | null>(null);
  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [mistakes]);
  return (
    <form
      ref={formRef}
      noValidate
      aria-busy={busy ? 'true' : undefined}
      onSubmit={(event: Sent) => {
        const values = valuesOf(event);
        if (!busy) onSubmit(values);
      }}
    >
      <Stack>
        {error === undefined ? null : (
          <Notice tone="danger" alert>
            {error}
          </Notice>
        )}
        {children}
      </Stack>
    </form>
  );
}
