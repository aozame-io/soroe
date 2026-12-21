import { useId, useState } from 'react';

export type TextFieldProps = {
  label: string;
  placeholder?: string;
  helperText?: string;
  error?: string | undefined;
  type?: 'text' | 'email' | 'password';
  defaultValue?: string;
  maxLength?: number;
  onChange?: (value: string) => void;
};

export function TextField({
  label,
  placeholder,
  helperText,
  error,
  type = 'text',
  defaultValue = '',
  maxLength,
  onChange,
}: TextFieldProps) {
  const id = useId();
  const [value, setValue] = useState(defaultValue);
  return (
    <div style={{ display: 'grid', gap: 4, width: 280 }}>
      <label htmlFor={id} style={{ fontWeight: 600, fontSize: 13 }}>
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        aria-invalid={Boolean(error)}
        onChange={(e) => {
          setValue(e.target.value);
          onChange?.(e.target.value);
        }}
        style={{
          padding: '8px 10px',
          borderRadius: 8,
          border: `1px solid ${error === undefined ? 'var(--acme-border, #d0d4da)' : '#d6334b'}`,
          background: 'var(--acme-surface, #fff)',
          color: 'inherit',
          font: 'inherit',
        }}
      />
      <small style={{ color: error === undefined ? 'var(--acme-muted, #6b7380)' : '#d6334b' }}>
        {error ?? helperText}
        {maxLength === undefined ? '' : ` (${value.length}/${maxLength})`}
      </small>
    </div>
  );
}
