/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ComponentProps } from '#jsx';

import { cx } from '../../src/dom';

import s from './stack.module.css';

export type StackProps = ComponentProps<'div'> & {
  /** Side by side, on to the next line when there is no room. */
  row?: boolean;
  /** The space between: tokens. */
  gap?: 's' | 'm' | 'l' | 'xl';
  /** In a row: where what is in it goes. `between` pushes the first and the last to the edges. */
  align?: 'start' | 'center' | 'between' | 'end';
};

/** Things below or beside each other, evenly spaced. Nothing else sets a margin. */
export function Stack({
  row = false,
  gap = 'l',
  align = 'start',
  className,
  ...props
}: StackProps) {
  return (
    <div
      {...props}
      className={cx(
        s['stack'],
        row && s['is-row'],
        gap !== 'l' && s[`is-${gap}`],
        align !== 'start' && s[`is-${align}`],
        className,
      )}
    />
  );
}
