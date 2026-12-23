import { PlusIcon } from '@soroe/icons/preact';
import { Button } from '@soroe/ui/preact';
import { useState } from 'preact/hooks';

export type StepperProps = { label: string; max?: number; onChange?: (value: number) => void };

export function Stepper({ label, max = 5, onChange }: StepperProps) {
  const [value, setValue] = useState(0);
  const add = () => {
    const next = Math.min(max, value + 1);
    setValue(next);
    onChange?.(next);
  };
  return (
    <Button onClick={add}>
      <PlusIcon />
      {label}: {value}
    </Button>
  );
}
