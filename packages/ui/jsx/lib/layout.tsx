/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ComponentProps, ReactNode } from '#jsx';

import { cx } from '../../src/dom';

import s from './grid.module.css';

export type GridProps = ComponentProps<'div'> & {
  /** The least width of a column. As many as fit stand next to each other. */
  column?: 's' | 'm' | 'l';
};

/** Things of the same kind in columns of the same width, such as `Card`s. */
export function Grid({ column = 'm', className, ...props }: GridProps) {
  return (
    <div {...props} className={cx(s['grid'], column !== 'm' && s[`is-${column}`], className)} />
  );
}

export type SeparatorProps = {
  /** A word in the middle of the line: `or`, between two ways to do the same thing. */
  children?: ReactNode;
};

/** A line between two parts. If a heading or space can do it, take that. */
export function Separator({ children }: SeparatorProps) {
  if (children === undefined) return <hr className={s['line']} />;
  // Not a `separator`: a screen reader would not read the word in one
  return <div className={s['worded']}>{children}</div>;
}

export type VisuallyHiddenProps = {
  children: ReactNode;
  /** What changes in it is read at once. Keep it on the page while it is empty. */
  status?: boolean;
};

/** Text for screen readers only: what the eye sees from the place or the picture. */
export function VisuallyHidden({ children, status = false }: VisuallyHiddenProps) {
  return (
    <span className={s['hidden']} role={status ? 'status' : undefined}>
      {children}
    </span>
  );
}
