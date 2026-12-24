/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ComponentProps } from '#jsx';

import { cx } from '../src/dom';
import { command } from './command';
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
    /**
     * What it does is going on: it turns, and another press does nothing. It keeps the focus, which a
     * `disabled` one loses.
     */
    busy?: boolean;
  };

/** A press that does nothing, and does not send the form either. */
const ignore = (e: { preventDefault: () => void }): void => e.preventDefault();

/** What a button that waits is given over its own. */
const BUSY = { 'aria-busy': 'true', 'aria-disabled': 'true', onClick: ignore } as const;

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
  busy = false,
  ...props
}: ButtonProps) {
  const base = cx(baseClass(tone, quiet), busy && s['is-busy']);
  return (
    <button
      type="button"
      {...command(opens, closes)}
      {...props}
      {...(busy ? BUSY : {})}
      {...lookOf(base, { size, accent, className, style })}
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
    /** The id of a `Dialog` or a `Drawer` to open, as in `Button`. */
    opens?: string;
    /** The id of one to close. */
    closes?: string;
    /** What it does is going on: it turns, and another press does nothing. As in `Button`. */
    busy?: boolean;
  };

/** A small button with only an icon, inside a row or a table. */
export function IconButton({
  icon,
  label,
  size,
  accent,
  className,
  style,
  opens,
  closes,
  busy = false,
  ...props
}: IconButtonProps) {
  return (
    <button
      type="button"
      {...command(opens, closes)}
      title={label}
      aria-label={label}
      {...props}
      {...(busy ? BUSY : {})}
      {...lookOf(cx(s['icon-btn'], busy && s['is-busy']), { size, accent, className, style })}
    >
      <Icon name={icon} />
    </button>
  );
}
