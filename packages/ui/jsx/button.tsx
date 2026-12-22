/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ComponentProps } from '#jsx';

import { cx } from '../src/dom';
import type { IconRef } from '../src/icons';
import { Icon } from './icon';

import s from '../src/button.module.css';

export type ButtonProps = ComponentProps<'button'> & {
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
export function Button({ className, opens, closes, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      {...command(opens, closes)}
      {...props}
      className={cx(s['btn'], className)}
    />
  );
}

export type ButtonLinkProps = ComponentProps<'a'> & { href: string };

/** A link that looks like a button. It opens in a new tab: links in the UI lead out of the catalog. */
export function ButtonLink({ className, children, ...props }: ButtonLinkProps) {
  return (
    <a target="_blank" rel="noreferrer" {...props} className={cx(s['btn'], className)}>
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
