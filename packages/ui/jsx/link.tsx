/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ComponentProps } from '#jsx';

import { cx } from '../src/dom';

import s from '../src/link.module.css';

export type LinkProps = ComponentProps<'a'> & { href: string };

/** A link in a text or a list. One that starts something important may be a `ButtonLink`. */
export function Link({ className, children, ...props }: LinkProps) {
  return (
    <a {...props} className={cx(s['link'], className)}>
      {children}
    </a>
  );
}
