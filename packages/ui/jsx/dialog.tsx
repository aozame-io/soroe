/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ComponentProps, ReactNode } from '#jsx';

import { cx } from '../src/dom';

import s from '../src/dialog.module.css';
import m from '../src/motion.module.css';

export type DialogProps = Omit<ComponentProps<'dialog'>, 'id' | 'title' | 'open'> & {
  /** What the `opens` and `closes` of a `Button` name. */
  id: string;
  title: string;
  description?: ReactNode;
  wide?: boolean;
};

/** A modal dialog, closed until a `<Button opens={id}>` is pressed. Escape closes it. */
export function Dialog({
  id,
  title,
  description,
  wide = false,
  className,
  children,
  ...props
}: DialogProps) {
  const titleId = `${id}-title`;
  return (
    <dialog
      aria-labelledby={titleId}
      aria-describedby={description === undefined ? undefined : `${id}-description`}
      {...props}
      id={id}
      className={cx(s['dialog'], m['shows'], wide && s['is-wide'], className)}
    >
      <h2 id={titleId}>{title}</h2>
      {description === undefined ? null : <p id={`${id}-description`}>{description}</p>}
      {children}
    </dialog>
  );
}

/** The buttons at the end of a dialog: the one that goes on is last. */
export function DialogActions({ children }: { children?: ReactNode }) {
  return <div className={s['dialog-actions']}>{children}</div>;
}
