/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useMemo, type ComponentProps, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import type { KeyEvent } from '../../src/keys';
import { newHold, pressing, stopHold } from './keyPress';

import s from './keyButton.module.css';

/** `strong`: a key that does something, such as deleting. `accent`: the one that ends the entry. */
export type KeyTone = 'plain' | 'strong' | 'accent';

export type KeyButtonProps = {
  /** What stands on the key: a character, a word or an icon. */
  label: ReactNode;
  /** What a screen reader says. Needed where the label is an icon or says too little. */
  name?: string | undefined;
  tone?: KeyTone | undefined;
  /** How many columns wide it is. Halves are fine. */
  span?: number | undefined;
  /** Acts at once, and again and again while it is held. */
  repeat?: boolean | undefined;
  /** For a key that is on or off, such as the one for capitals. */
  pressed?: boolean | undefined;
  disabled?: boolean | undefined;
  /** Leaves the focus where it is when the key is pressed with a pointer. */
  keepFocus?: boolean | undefined;
  tabIndex?: number | undefined;
  onFocus?: (() => void) | undefined;
  onPress: () => void;
};

/** A custom property in a `style`, which the types of the frameworks do not know. */
const vars = (values: Record<string, string>): ComponentProps<'button'>['style'] => values;

const pressedText = (pressed: boolean | undefined): 'true' | 'false' | undefined => {
  if (pressed === undefined) return undefined;
  return pressed ? 'true' : 'false';
};

/**
 * One key of a pad on the screen: of the on-screen keyboard and of the calculator. It is pressed
 * when the finger lifts on it, and keeps the focus in the field that is typed into.
 */
export function KeyButton({
  label,
  name,
  tone = 'plain',
  span = 1,
  repeat = false,
  pressed,
  disabled = false,
  keepFocus = true,
  tabIndex,
  onFocus,
  onPress,
}: KeyButtonProps) {
  const hold = useMemo(newHold, []);
  const press = pressing(hold, { act: onPress, repeat, keepFocus });
  useEffect(() => () => stopHold(hold), [hold]);
  // A key that is taken away while it is held must not go on
  useEffect(() => {
    if (disabled) stopHold(hold);
  }, [disabled, hold]);
  return (
    <button
      type="button"
      className={cx(s['key'], tone !== 'plain' && s[`is-${tone}`])}
      style={vars({ '--key-span': String(span) })}
      aria-label={name}
      aria-pressed={pressedText(pressed)}
      disabled={disabled}
      tabIndex={tabIndex}
      {...(onFocus === undefined ? {} : { onFocus })}
      onPointerDown={press.onPointerDown}
      onMouseDown={press.onMouseDown}
      onPointerUp={press.onPointerUp}
      onPointerCancel={press.onPointerCancel}
      onClick={press.onClick}
    >
      {label}
    </button>
  );
}

export type KeyPadProps = {
  /** How many keys of the usual width fit side by side. */
  columns: number;
  /** What the pad is, for screen readers. */
  label?: string | undefined;
  /** The language of the keys, where it is not the page's: `ja`. */
  lang?: string | undefined;
  className?: string | undefined;
  /** Drawn, but not seen and not pressed: while the keys are not ready. */
  hidden?: boolean | undefined;
  onKeyDown?: ((e: KeyEvent) => void) | undefined;
  /** `KeyRow`s. */
  children?: ReactNode;
};

/**
 * The rows of keys. The keys go from left to right in every language, as on a real keyboard. It is
 * as wide as its place, up to a width at which the keys are still near each other.
 */
export function KeyPad({
  columns,
  label,
  lang,
  className,
  hidden = false,
  onKeyDown,
  children,
}: KeyPadProps) {
  return (
    <div
      className={cx(s['pad'], hidden && s['is-hidden'], className)}
      style={vars({ '--key-columns': String(columns) })}
      role="group"
      aria-label={label}
      lang={lang}
      dir="ltr"
      {...(onKeyDown === undefined ? {} : { onKeyDown })}
    >
      {children}
    </div>
  );
}

/** One row of a `KeyPad`. A row with fewer columns than the pad stands in the middle. */
export function KeyRow({ children }: { children?: ReactNode }) {
  return <div className={s['row']}>{children}</div>;
}

/** A place in a row that is left free, as wide as a key of that `span`. */
export function KeyGap({ span = 1 }: { span?: number | undefined }) {
  return <span className={s['gap']} style={vars({ '--key-span': String(span) })} />;
}
