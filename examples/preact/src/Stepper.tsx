import { useState } from 'preact/hooks';

export type StepperProps = {
  label: string;
  min?: number;
  max?: number;
  step?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
};

/** A number stepper written with Preact hooks. */
export function Stepper({
  label,
  min = 0,
  max = 10,
  step = 1,
  defaultValue = min,
  onChange,
}: StepperProps) {
  const [value, setValue] = useState(defaultValue);
  const change = (next: number) => {
    const clamped = Math.min(max, Math.max(min, next));
    setValue(clamped);
    onChange?.(clamped);
  };
  const button = {
    width: '32px',
    height: '32px',
    border: '1px solid #d0d4da',
    borderRadius: '8px',
    background: '#fff',
    font: '600 16px system-ui',
    cursor: 'pointer',
  };
  return (
    <div
      role="group"
      aria-label={label}
      style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', font: '14px system-ui' }}
    >
      <span style={{ fontWeight: 600 }}>{label}</span>
      <button
        type="button"
        aria-label="decrease"
        disabled={value <= min}
        onClick={() => {
          change(value - step);
        }}
        style={button}
      >
        −
      </button>
      <output aria-live="polite" style={{ minWidth: '2ch', textAlign: 'center' }}>
        {value}
      </output>
      <button
        type="button"
        aria-label="increase"
        disabled={value >= max}
        onClick={() => {
          change(value + step);
        }}
        style={button}
      >
        +
      </button>
    </div>
  );
}
