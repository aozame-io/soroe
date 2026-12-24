/** @jsxImportSource #jsx */
import { KeyIcon } from '@soroe/icons';
import { Button, Separator, Stack } from '@soroe/ui/preact';

import type { Provider } from './form';

const NONE: readonly Provider[] = [];

export type OtherWaysInProps = {
  /** The services the app lets its users sign in with. */
  providers?: readonly Provider[];
  onProvider?: (id: string) => void;
  /** Shows the button for a passkey. The app then asks the browser (`navigator.credentials.get`). */
  onPasskey?: (() => void) | undefined;
  busy?: boolean | undefined;
};

/** The ways in that need no password here, below a line that says `or`. */
export function OtherWaysIn({
  providers = NONE,
  onProvider,
  onPasskey,
  busy = false,
}: OtherWaysInProps) {
  if (providers.length === 0 && onPasskey === undefined) return null;
  return (
    <Stack>
      <Separator>or</Separator>
      {onPasskey === undefined ? null : (
        <Button disabled={busy} onClick={onPasskey}>
          <KeyIcon />
          Sign in with a passkey
        </Button>
      )}
      {providers.map(({ id, label, icon }) => (
        <Button key={id} disabled={busy} onClick={() => onProvider?.(id)}>
          {icon}
          {label}
        </Button>
      ))}
    </Stack>
  );
}
