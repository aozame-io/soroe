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
    <button type="button" onClick={add}>
      {label}: {value}
    </button>
  );
}
