import { useState } from 'hono/jsx/dom';

export type ToggleProps = { label: string; defaultOn?: boolean; onToggle?: (on: boolean) => void };

export function Toggle({ label, defaultOn = false, onToggle }: ToggleProps) {
  const [on, setOn] = useState(defaultOn);
  const flip = () => {
    setOn(!on);
    onToggle?.(!on);
  };
  return (
    <button type="button" onClick={flip}>
      {on ? '✓ ' : null}
      {label}
    </button>
  );
}
