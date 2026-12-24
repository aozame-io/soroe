/** @jsxImportSource #jsx */
import { KeyIcon, MailIcon, MessageIcon, ShieldCheckIcon, SmartphoneIcon } from '@soroe/icons';
import {
  Button,
  Choice,
  CodeField,
  FormField,
  Link,
  Muted,
  Notice,
  Stack,
  TextField,
} from '@soroe/ui/preact';

import type { ReactNode } from '#jsx';

import type { Mistakes } from './form';
import { AuthForm, AuthFrame } from './frame';
import { Resend } from './resend';

/** The second step is asked less often on a device the user says is theirs. */
function Trust() {
  return (
    <Choice type="checkbox" name="trust" value="yes">
      Do not ask again on this device for 30 days
    </Choice>
  );
}

/** Not for a spelling checker. The frameworks do not agree on the types of these two. */
const AS_TYPED: Record<string, string> = { autoCapitalize: 'none', spellCheck: 'false' };

/** The way to the other ways of the second step, below the card. */
function Elsewhere() {
  return <Link href="#other-ways">Use another way</Link>;
}

export type CodeStepProps = {
  /** Where the code comes from: an app that makes one, or a message that was just sent. */
  from: 'app' | 'sms' | 'email';
  /** The heading, where the code is not a second step: `Check your email` after signing up. */
  title?: string;
  /** Below the card. Left out, the way to the other ways of the second step. */
  footer?: ReactNode;
  /** Where it was sent, with most of it hidden: `•••• 5678`. */
  sentTo?: string;
  onSubmit: (values: Record<string, string>) => void;
  /** Sends another one. Left out for an app, which always has one. */
  onResend?: () => void;
  busy?: boolean;
  error?: ReactNode;
  mistakes?: Mistakes | undefined;
};

const LEADS = {
  app: 'Type the 6 digits from your authenticator app.',
  sms: 'We sent 6 digits by text message. They work for 10 minutes.',
  email: 'We sent 6 digits by email. They work for 10 minutes.',
} as const;

/**
 * The second step with a code. `CodeField` is one field with `autoComplete="one-time-code"`: the
 * phone offers the code from the message, a password manager fills in its own, and it can be pasted.
 */
export function CodeStep(props: CodeStepProps) {
  const {
    from,
    title = 'Two-step verification',
    footer = <Elsewhere />,
    sentTo,
    onSubmit,
    onResend,
    busy = false,
    error,
    mistakes,
  } = props;
  return (
    <AuthFrame title={title} lead={LEADS[from]} footer={footer}>
      <AuthForm onSubmit={onSubmit} busy={busy} error={error} mistakes={mistakes}>
        <FormField
          label="Verification code"
          hint={sentTo === undefined ? undefined : <>Sent to {sentTo}</>}
          error={mistakes?.['code']}
        >
          {(control) => <CodeField {...control} name="code" readOnly={busy} />}
        </FormField>
        <Trust />
        <Button type="submit" tone="primary" busy={busy}>
          Verify
        </Button>
        {onResend === undefined ? null : <Resend onResend={onResend} />}
      </AuthForm>
    </AuthFrame>
  );
}

export type PasskeyStepProps = {
  /** Asks the browser for the passkey or the security key (`navigator.credentials.get`). */
  onStart: () => void;
  /** The browser is asking: its own window is open. */
  busy?: boolean;
  /** It was cancelled, or the key is not one of this account. */
  error?: ReactNode;
};

/** The second step with a passkey or a security key. The browser shows its own window for it. */
export function PasskeyStep({ onStart, busy = false, error }: PasskeyStepProps) {
  return (
    <AuthFrame
      title="Two-step verification"
      lead="Use your passkey or security key to show that it is you."
      footer={<Elsewhere />}
    >
      <Stack>
        {error === undefined ? null : (
          <Notice tone="danger" alert>
            {error}
          </Notice>
        )}
        <Button tone="primary" busy={busy} onClick={onStart}>
          <KeyIcon />
          Use a passkey
        </Button>
        <Muted>Your browser asks for your fingerprint, your face or the key.</Muted>
      </Stack>
    </AuthFrame>
  );
}

export type BackupCodeStepProps = Pick<CodeStepProps, 'onSubmit' | 'busy' | 'error' | 'mistakes'>;

/** One of the backup codes kept for the day the phone is gone. It is not a code a phone fills in. */
export function BackupCodeStep({ onSubmit, busy = false, error, mistakes }: BackupCodeStepProps) {
  return (
    <AuthFrame
      title="Use a backup code"
      lead="Type one of the backup codes you saved when you turned on two-step verification."
      footer={<Elsewhere />}
    >
      <AuthForm onSubmit={onSubmit} busy={busy} error={error} mistakes={mistakes}>
        <FormField
          label="Backup code"
          hint="Each code works once. Spaces and dashes do not matter."
          error={mistakes?.['backup']}
        >
          {(control) => (
            <TextField
              {...control}
              name="backup"
              autoComplete="off"
              {...AS_TYPED}
              readOnly={busy}
            />
          )}
        </FormField>
        <Button type="submit" tone="primary" busy={busy}>
          Verify
        </Button>
      </AuthForm>
    </AuthFrame>
  );
}

type Way = 'passkey' | 'app' | 'sms' | 'email' | 'backup';

const WAYS = [
  { id: 'passkey', icon: <KeyIcon />, label: 'Passkey or security key' },
  { id: 'app', icon: <SmartphoneIcon />, label: 'Code from your authenticator app' },
  { id: 'sms', icon: <MessageIcon />, label: 'Code by text message' },
  { id: 'email', icon: <MailIcon />, label: 'Code by email' },
  { id: 'backup', icon: <ShieldCheckIcon />, label: 'Backup code' },
] as const;

export type OtherWaysProps = {
  /** The ways this account has set up. Only those are shown. */
  ways: readonly Way[];
  onChoose: (way: Way) => void;
};

/** Every way this account has for the second step, and where to go when none of them is at hand. */
export function OtherWays({ ways, onChoose }: OtherWaysProps) {
  return (
    <AuthFrame
      title="Choose how to verify"
      footer={
        <>
          None of these at hand? <Link href="#recover">Get back into your account</Link>
        </>
      }
    >
      <Stack>
        {WAYS.filter(({ id }) => ways.includes(id)).map(({ id, icon, label }) => (
          <Button key={id} onClick={() => onChoose(id)}>
            {icon}
            {label}
          </Button>
        ))}
      </Stack>
    </AuthFrame>
  );
}
