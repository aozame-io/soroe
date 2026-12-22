/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ComponentProps } from '#jsx';

import { cx } from '../src/dom';

import s from '../src/card.module.css';

/** A box around things that belong together. */
export function Card({ className, ...props }: ComponentProps<'div'>) {
  return <div {...props} className={cx(s['card'], className)} />;
}
