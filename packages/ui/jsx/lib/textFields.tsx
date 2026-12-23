/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CloseIcon, EyeIcon, EyeOffIcon, MinusIcon, PlusIcon, SearchIcon } from '#icons';
import { useState } from '#jsx';

import { cx } from '../../src/dom';
import { ariaBool } from '../aria';
import { IconButton } from '../button';
import { TextField, type TextFieldProps } from '../field';
import { Icon } from '../icon';
import { lookOf, type LookProps } from '../look';
import { useWords } from './context';
import { inputOf, tellChange, typeValue, type FieldEvent, type FieldKeyEvent } from './input';

import s from './textFields.module.css';

type FieldProps = Omit<
  TextFieldProps,
  'type' | 'role' | 'list' | 'className' | 'style' | 'before' | 'after'
> &
  LookProps & {
    disabled?: boolean | undefined;
  };

export type SearchFieldProps = FieldProps & {
  /** The name of the button that empties the field: `Clear`. */
  clearLabel?: string;
};

function clear(e: FieldEvent): void {
  const input = inputOf(e);
  if (input === null) return;
  typeValue(input, '');
  input.focus();
}

/** Words to search for. Escape, or the button that shows when there are some, takes them away. */
export function SearchField({
  clearLabel,
  size,
  accent,
  className,
  style,
  ...props
}: SearchFieldProps) {
  const words = useWords();
  return (
    <span {...lookOf(s['field'], { size, accent, className, style })}>
      <span className={s['search-icon']}>
        <Icon name={SearchIcon} />
      </span>
      <TextField
        placeholder=" " // the button shows while there is none to see
        {...props}
        type="search"
        className={s['search']}
        onKeyDown={(e: FieldKeyEvent) => {
          if (e.key !== 'Escape' || (inputOf(e)?.value ?? '') === '') return;
          // Not also the dialog around it
          e.preventDefault();
          e.stopPropagation();
          clear(e);
        }}
      />
      <IconButton
        icon={<CloseIcon />}
        label={clearLabel ?? words.clear}
        disabled={props.disabled}
        className={s['clear']}
        onClick={clear}
      />
    </span>
  );
}

export type PasswordFieldProps = FieldProps & {
  /** The name of the button that shows what was typed: `Show password`. */
  showLabel?: string;
};

/** When shown, not sent to a spelling checker. The frameworks do not agree on the types. */
const AS_TYPED: Record<string, string> = { autoCapitalize: 'none', spellCheck: 'false' };

// Two objects, because Preact has other types for each `type`
const AS_TEXT = { type: 'text' } as const;
const AS_PASSWORD = { type: 'password' } as const;

/** A password. For a new one set `autoComplete="new-password"`, else `"current-password"`. */
export function PasswordField({
  showLabel,
  size,
  accent,
  className,
  style,
  ...props
}: PasswordFieldProps) {
  const words = useWords();
  const [shown, setShown] = useState(false);
  return (
    <span {...lookOf(s['field'], { size, accent, className, style })}>
      <TextField
        {...AS_TYPED}
        {...props}
        {...(shown ? AS_TEXT : AS_PASSWORD)}
        className={s['password']}
      />
      <IconButton
        icon={shown ? <EyeOffIcon /> : <EyeIcon />}
        label={showLabel ?? words.showPassword}
        aria-pressed={ariaBool(shown)}
        disabled={props.disabled}
        className={s['end']}
        onClick={() => setShown(!shown)}
      />
    </span>
  );
}

export type CodeFieldProps = FieldProps & {
  /** How many digits there are. */
  length?: number;
};

/** The digits of a code sent by mail or phone. One field, so that it can be pasted and filled in. */
export function CodeField({ length = 6, className, ...props }: CodeFieldProps) {
  return (
    <TextField
      dir="ltr"
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern={`[0-9]{${String(length)}}`}
      maxLength={length}
      {...props}
      className={cx(s['code'], className)}
    />
  );
}

export type NumberFieldProps = FieldProps & {
  /** The names of the buttons: `Decrease` and `Increase`. */
  decreaseLabel?: string;
  increaseLabel?: string;
};

/** Steps as the arrow keys do: by `step`, and not past `min` and `max`. */
function stepBy(e: FieldEvent, to: 'up' | 'down'): void {
  const input = inputOf(e);
  if (input === null) return;
  const before = input.value;
  if (to === 'up') input.stepUp();
  else input.stepDown();
  if (input.value !== before) tellChange(input);
}

/**
 * An amount to type or to step through, with the arrow keys too. Not for numbers that are names, as
 * a phone number. The buttons are not in the way of the Tab key.
 */
export function NumberField({
  decreaseLabel,
  increaseLabel,
  size,
  accent,
  className,
  style,
  ...props
}: NumberFieldProps) {
  const words = useWords();
  const button = { tabIndex: -1, disabled: props.disabled } as const;
  return (
    <span {...lookOf(s['number'], { size, accent, className, style })}>
      <TextField {...props} type="number" className={s['number-input']} />
      <IconButton
        {...button}
        icon={<MinusIcon />}
        label={decreaseLabel ?? words.decrease}
        className={s['step']}
        onClick={(e: FieldEvent) => stepBy(e, 'down')}
      />
      <IconButton
        {...button}
        icon={<PlusIcon />}
        label={increaseLabel ?? words.increase}
        className={s['step']}
        onClick={(e: FieldEvent) => stepBy(e, 'up')}
      />
    </span>
  );
}

export type FileFieldProps = FieldProps;

/** Files to send, with the browser's own button and words. `accept` and `multiple` as in HTML. */
export function FileField({ className, ...props }: FileFieldProps) {
  return <TextField {...props} type="file" className={cx(s['file'], className)} />;
}
