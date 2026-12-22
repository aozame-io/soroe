/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ComponentProps, ReactNode } from '#jsx';

import { cx } from '../src/dom';

import s from '../src/text.module.css';

export type LinkProps = ComponentProps<'a'> & { href: string };

/** A link in a text or a list. One that starts something important may be a `ButtonLink`. */
export function Link({ className, children, ...props }: LinkProps) {
  return (
    <a {...props} className={cx(s['link'], className)}>
      {children}
    </a>
  );
}

export type DisclosureProps = {
  title: ReactNode;
  /** Whether it starts open. The browser opens and closes it. */
  open?: boolean;
  children: ReactNode;
};

/** Details that only some readers want, closed until asked for. Works without client JavaScript. */
export function Disclosure({ title, open = false, children }: DisclosureProps) {
  return (
    <details className={s['disclosure']} open={open}>
      <summary>{title}</summary>
      <div>{children}</div>
    </details>
  );
}
