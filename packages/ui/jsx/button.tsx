/** @jsxImportSource #jsx */
import type { ComponentProps } from '#jsx';

import { cx } from '../src/dom';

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
