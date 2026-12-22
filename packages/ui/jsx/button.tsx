/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ComponentProps } from '#jsx';

import { cx } from '../src/dom';
import { Icon, type IconLike } from './icon';
import { lookOf, type Look } from './look';

import s from '../src/button.module.css';

/** `primary`: the one thing to do here, at most once in a view. `danger`: it cannot be undone. */
export type ButtonTone = 'neutral' | 'primary' | 'danger';

type ButtonLook = Look & {
  tone?: ButtonTone;
  /** No line around it until it is pointed at: for a bar, a row, or beside a more important one. */
  quiet?: boolean;
};

const baseClass = (tone: ButtonTone, quiet: boolean): string | undefined =>
  cx(s['btn'], tone !== 'neutral' && s[`is-${tone}`], quiet && s['is-quiet']);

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
  size,
  accent,
  className,
  style,
  opens,
  closes,
  ...props
}: ButtonProps) {
  return (
    <button
      type="button"
      {...command(opens, closes)}
      {...props}
      {...lookOf(baseClass(tone, quiet), { size, accent, className, style })}
    />
  );
}

export type ButtonLinkProps = ComponentProps<'a'> & ButtonLook & { href: string };

/** A link that looks like a button: it leads somewhere, where a `Button` does something. */
export function ButtonLink({
  tone = 'neutral',
  quiet = false,
  size,
  accent,
  className,
  style,
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <a {...props} {...lookOf(baseClass(tone, quiet), { size, accent, className, style })}>
      {children}
    </a>
  );
}

export type IconButtonProps = Omit<ComponentProps<'button'>, 'children'> &
  Look & {
    icon: IconLike;
    /** The accessible name and the tooltip. */
    label: string;
  };

/** A small button with only an icon, inside a row or a table. */
export function IconButton({
  icon,
  label,
  size,
  accent,
  className,
  style,
  ...props
}: IconButtonProps) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      {...props}
      {...lookOf(s['icon-btn'], { size, accent, className, style })}
    >
      <Icon name={icon} />
    </button>
  );
}
