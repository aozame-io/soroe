import { useId } from 'hono/jsx';

export type TextFieldProps = {
  label: string;
  name?: string | undefined;
  type?: 'text' | 'email' | 'password' | undefined;
  value?: string | undefined;
  placeholder?: string | undefined;
  hint?: string | undefined;
  error?: string | undefined;
  onInput?: ((value: string) => void) | undefined;
};

export function TextField({
  label,
  name,
  type = 'text',
  value,
  placeholder,
  hint,
  error,
  onInput,
}: TextFieldProps) {
  const id = useId();
  const describedBy =
    error === undefined ? (hint === undefined ? undefined : `${id}-hint`) : `${id}-error`;
  return (
    <label className="field">
      <span className="field__label">{label}</span>
      <input
        className="field__input"
        name={name}
        type={type}
        value={value}
        placeholder={placeholder}
        aria-invalid={error === undefined ? undefined : 'true'}
        aria-describedby={describedBy}
        onInput={(e: Event) => {
          if (e.currentTarget instanceof HTMLInputElement) onInput?.(e.currentTarget.value);
        }}
      />
      {error === undefined ? (
        hint !== undefined && (
          <span id={`${id}-hint`} className="field__hint">
            {hint}
          </span>
        )
      ) : (
        <span id={`${id}-error`} className="field__error">
          {error}
        </span>
      )}
    </label>
  );
}
