/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ComponentProps } from '#jsx';

import { lookOf, type Look } from './look';

import s from '../src/link.module.css';

export type LinkProps = ComponentProps<'a'> & Pick<Look, 'accent'> & { href: string };

/** A link in a text or a list. One that starts something important may be a `ButtonLink`. */
export function Link({ accent, className, style, children, ...props }: LinkProps) {
  return (
    <a {...props} {...lookOf(s['link'], { accent, className, style })}>
      {children}
    </a>
  );
}
