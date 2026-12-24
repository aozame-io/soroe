/** @jsxImportSource #jsx */
import { Button, Muted, Stack } from '@soroe/ui/preact';

import { useEffect, useState } from '#jsx';

export type ResendProps = {
  /** Sends it again. The wait then starts anew. */
  onResend: () => void;
  /** How long to wait between two sendings, in seconds. The server has to keep to it as well. */
  wait?: number;
};

/**
 * The button that sends a code or a link again, and how long it is until it may be pressed. The
 * seconds are not read out one by one: the button says that it is off, and why is beside it.
 */
export function Resend({ onResend, wait = 30 }: ResendProps) {
  const [left, setLeft] = useState(wait);
  useEffect(() => {
    if (left <= 0) return undefined;
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);
  return (
    <Stack row gap="m">
      <Button
        aria-disabled={left > 0 ? 'true' : undefined}
        onClick={() => {
          if (left > 0) return;
          onResend();
          setLeft(wait);
        }}
      >
        Send it again
      </Button>
      {left > 0 ? <Muted>You can send it again in {left} seconds.</Muted> : null}
    </Stack>
  );
}
