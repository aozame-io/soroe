/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useId, type ComponentProps, type ReactNode } from '#jsx';

import { checkedOf, cx } from '../src/dom';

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

export type TextAreaProps = ComponentProps<'textarea'> & {
  /** Marks a value that cannot be used, for the eye and for screen readers. */
  invalid?: boolean;
  /** For JSON and the like: a fixed-width font. */
  code?: boolean;
};

/** Several lines of text. */
export function TextArea({ invalid = false, code = false, className, ...props }: TextAreaProps) {
  return (
    <textarea
      rows={3}
      aria-invalid={invalid ? 'true' : undefined}
      {...props}
      className={cx(s['input'], code && s['is-code'], invalid && s['is-invalid'], className)}
    />
  );
}

export type SelectProps = ComponentProps<'select'> & {
  /** Marks a value that cannot be used, for the eye and for screen readers. */
  invalid?: boolean;
};

/** One value out of a list, as `<option>`s: the browser's own list. In a bar, use `ToolSelect`. */
export function Select({ invalid = false, className, ...props }: SelectProps) {
  return (
    <select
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

export type ChoiceProps = Omit<
  ComponentProps<'input'>,
  'type' | 'role' | 'checked' | 'onChange' | 'className'
> & {
  type: 'radio' | 'checkbox';
  /** The label. */
  children: ReactNode;
  checked: boolean;
  onChange?: ((checked: boolean) => void) | undefined;
  className?: string | undefined;
};

/** A radio button or a checkbox with its label. Radio buttons of one question share a `name`. */
export function Choice({
  type,
  children,
  checked,
  onChange,
  className,
  lang,
  title,
  ...props
}: ChoiceProps) {
  return (
    <label className={cx(s['option'], className)} lang={lang} title={title}>
      <input
        {...props}
        type={type}
        checked={checked}
        onChange={(e: { target: EventTarget | null }) => onChange?.(checkedOf(e))}
      />
      <span>{children}</span>
    </label>
  );
}

export type ChoicesProps = {
  /** `radiogroup` for radio buttons, `group` for checkboxes. */
  role?: 'group' | 'radiogroup';
  /** The question, for screen readers. */
  label?: string;
  /** Next to each other instead of below. */
  inline?: boolean;
  children: ReactNode;
};

/** The choices of one question. */
export function Choices({ role, label, inline = false, children }: ChoicesProps) {
  return (
    <div className={cx(s['options'], inline && s['is-inline'])} role={role} aria-label={label}>
      {children}
    </div>
  );
}
