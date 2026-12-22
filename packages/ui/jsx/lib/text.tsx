/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ComponentProps, ReactNode } from '#jsx';

import { cx } from '../../src/dom';

import s from './text.module.css';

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
  /** Makes the title a heading, so that screen readers can go from one to the next. */
  level?: 2 | 3 | 4;
  /** Of those with the same name, the browser keeps one open. */
  name?: string;
  /** Whether it starts open. The browser opens and closes it. */
  open?: boolean;
  children: ReactNode;
};

/** Details that only some readers want, closed until asked for. Works without client JavaScript. */
export function Disclosure({ title, level, name, open = false, children }: DisclosureProps) {
  const Title = level === undefined ? 'span' : (`h${level}` as const);
  return (
    <details className={s['disclosure']} name={name} open={open}>
      <summary>
        <Title>{title}</Title>
      </summary>
      <div>{children}</div>
    </details>
  );
}

/** `Disclosure`s of one kind, one below the other. Give them all the same `name` to keep one open. */
export function Accordion({ children }: { children: ReactNode }) {
  return <div className={s['accordion']}>{children}</div>;
}
