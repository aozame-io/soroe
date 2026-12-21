import type { TargetedInputEvent } from 'preact';
import { useId } from 'preact/hooks';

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
  const attrs = {
    className: 'field__input',
    name,
    defaultValue: value,
    placeholder,
    'aria-invalid': error === undefined ? undefined : true,
    'aria-describedby': describedBy,
    onInput: (e: TargetedInputEvent<HTMLInputElement>) => onInput?.(e.currentTarget.value),
  };
  return (
    <label className="field">
      <span className="field__label">{label}</span>
      {/* Preact types <input> as a union keyed by `type`, so a union-typed `type` matches no member: one literal per branch. */}
      {type === 'password' ? (
        <input type="password" {...attrs} />
      ) : type === 'email' ? (
        <input type="email" {...attrs} />
      ) : (
        <input type="text" {...attrs} />
      )}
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
