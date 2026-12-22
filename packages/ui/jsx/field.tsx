/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useId, type ComponentProps, type ReactNode } from '#jsx';

import { cx } from '../src/dom';

import s from '../src/field.module.css';

export type TextFieldProps = ComponentProps<'input'> & {
  /** Marks a value that cannot be used, for the eye and for screen readers. */
  invalid?: boolean;
};

/** One line of text, a number or a date. Give it an `id` with a `<label>`, or an `aria-label`. */
export function TextField({ invalid = false, className, ...props }: TextFieldProps) {
  return (
    <input
      type="text"
      aria-invalid={invalid ? 'true' : undefined}
      {...props}
      className={cx(s['input'], invalid && s['is-invalid'], className)}
    />
  );
}

export type SwitchProps = Omit<ComponentProps<'input'>, 'type' | 'role' | 'className'> & {
  /** The label. */
  children: ReactNode;
};

/** On or off, at once. In a form that is sent later, use a checkbox. */
export function Switch({ children, id, ...props }: SwitchProps) {
  const ownId = useId();
  const inputId = id ?? ownId;
  return (
    <label className={s['switch']} htmlFor={inputId}>
      {/* oxlint-disable-next-line jsx-a11y/role-has-required-aria-props -- チェックボックスは `checked` がそのまま aria-checked になる */}
      <input {...props} id={inputId} type="checkbox" role="switch" />
      <span className={s['switch-track']} />
      {children}
    </label>
  );
}
