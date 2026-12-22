/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ComponentProps } from '#jsx';

import { cx } from '../src/dom';

import s from '../src/heading.module.css';

export type HeadingProps = ComponentProps<'h1'> & {
  /** Where it is in the outline: one `1` a page, and none skipped. The size follows from it. */
  level: 1 | 2 | 3;
};

/** The title of a page or a part of it. */
export function Heading({ level, className, children, ...props }: HeadingProps) {
  const all = { ...props, className: cx(s['heading'], level !== 3 && s[`is-${level}`], className) };
  if (level === 1) return <h1 {...all}>{children}</h1>;
  if (level === 2) return <h2 {...all}>{children}</h2>;
  return <h3 {...all}>{children}</h3>;
}
