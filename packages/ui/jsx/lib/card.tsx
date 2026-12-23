/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ComponentProps, ReactNode } from '#jsx';

import { cx } from '../../src/dom';

import s from './card.module.css';

export type CardProps = Omit<ComponentProps<'div'>, 'title'> & {
  /** What the box holds, in bold at its top. With `level` it is a heading. */
  title?: ReactNode;
  /** Makes the title a heading, so that screen readers can go from one card to the next. */
  level?: 2 | 3 | 4;
  /** Beside the title, at the end of its line: a `Button`, a `Badge`. */
  actions?: ReactNode;
  /** Below a line at the bottom: what goes on from here, or when it was changed. */
  footer?: ReactNode;
};

/** A box around things that belong together. */
export function Card({ title, level, actions, footer, className, children, ...props }: CardProps) {
  const Title = level === undefined ? 'strong' : (`h${level}` as const);
  return (
    <div {...props} className={cx(s['card'], className)}>
      {(title !== undefined || actions !== undefined) && (
        <div className={s['head']}>
          {title !== undefined && <Title className={s['title']}>{title}</Title>}
          {actions !== undefined && <div className={s['actions']}>{actions}</div>}
        </div>
      )}
      {children}
      {footer !== undefined && <div className={s['footer']}>{footer}</div>}
    </div>
  );
}
