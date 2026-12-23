import { CheckIcon } from '@soroe/icons/hono';
import { Button } from '@soroe/ui/hono';
import { useState } from 'hono/jsx/dom';

export type ToggleProps = { label: string; defaultOn?: boolean; onToggle?: (on: boolean) => void };

export function Toggle({ label, defaultOn = false, onToggle }: ToggleProps) {
  const [on, setOn] = useState(defaultOn);
  const flip = () => {
    setOn(!on);
    onToggle?.(!on);
  };
  return (
    <Button onClick={flip}>
      {on ? <CheckIcon /> : null}
      {label}
    </Button>
  );
}
