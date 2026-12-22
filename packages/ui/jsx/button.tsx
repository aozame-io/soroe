/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ComponentProps } from '#jsx';

import { cx } from '../src/dom';
import type { IconRef } from '../src/icons';
import { Icon } from './icon';

import s from '../src/button.module.css';

/** `primary`: the one thing to do here, at most once in a view. `danger`: it cannot be undone. */
export type ButtonTone = 'neutral' | 'primary' | 'danger';

type ButtonLook = {
  tone?: ButtonTone;
  /** No line around it until it is pointed at: for a bar, a row, or beside a more important one. */
  quiet?: boolean;
  /** `s` for rows and narrow bars. */
  size?: 's' | 'm';
};

const lookClass = ({ tone, quiet, size }: Required<ButtonLook>): string | undefined =>
  cx(
    s['btn'],
    tone !== 'neutral' && s[`is-${tone}`],
    quiet && s['is-quiet'],
    size === 's' && s['is-small'],
  );

export type ButtonProps = ComponentProps<'button'> &
  ButtonLook & {
    /** The id of a `Dialog` to open. The browser does it, so it works without client JavaScript. */
    opens?: string;
    /** The id of a `Dialog` to close, in the same way. */
    closes?: string;
  };

/** Attributes of the browser's invoker commands. React has no types for them yet. */
function command(opens?: string, closes?: string): Record<string, string> {
  if (opens !== undefined) return { command: 'show-modal', commandfor: opens };
  if (closes !== undefined) return { command: 'close', commandfor: closes };
  return {};
}

/** A button with a label. In a form that it should send, give it `type="submit"`. */
export function Button({
  tone = 'neutral',
  quiet = false,
  size = 'm',
  className,
  opens,
  closes,
  ...props
}: ButtonProps) {
  return (
    <button
      type="button"
      {...command(opens, closes)}
      {...props}
      className={cx(lookClass({ tone, quiet, size }), className)}
    />
  );
}

export type ButtonLinkProps = ComponentProps<'a'> & ButtonLook & { href: string };

/** A link that looks like a button: it leads somewhere, where a `Button` does something. */
export function ButtonLink({
  tone = 'neutral',
  quiet = false,
  size = 'm',
  className,
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <a {...props} className={cx(lookClass({ tone, quiet, size }), className)}>
      {children}
    </a>
  );
}

export type IconButtonProps = Omit<ComponentProps<'button'>, 'children'> & {
  icon: IconRef;
  /** The accessible name and the tooltip. */
  label: string;
};

/** A small button with only an icon, inside a row or a table. */
export function IconButton({ icon, label, className, ...props }: IconButtonProps) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      {...props}
      className={cx(s['icon-btn'], className)}
    >
      <Icon name={icon} />
    </button>
  );
}
