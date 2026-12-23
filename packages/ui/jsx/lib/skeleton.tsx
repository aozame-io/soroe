/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { cx } from '../../src/dom';

import s from './skeleton.module.css';

export type SkeletonProps = {
  /** How many lines of text will be here. */
  lines?: number;
  /** `circle` for a face or an icon, `box` for a picture or a card. Left out, lines of text. */
  shape?: 'text' | 'circle' | 'box';
  /** Of a `circle` or a `box`, in any CSS length: `40px`, `100%`. A circle is as high as it is wide. */
  width?: string;
  /** Of a `box`. */
  height?: string;
};

/**
 * The shape of what is being loaded, so that the page does not jump. It says nothing to screen
 * readers: put a `Spinner` with a `label`, or `aria-busy` on what changes, beside it.
 */
export function Skeleton({ lines = 1, shape = 'text', width, height }: SkeletonProps) {
  if (shape !== 'text') {
    const high = shape === 'circle' ? width : height;
    const size = {
      ...(width === undefined ? {} : { width }),
      ...(high === undefined ? {} : { height: high }),
    };
    return (
      <span className={cx(s['skeleton'], s[`is-${shape}`])} style={size} aria-hidden="true">
        <span />
      </span>
    );
  }
  return (
    <span className={s['skeleton']} aria-hidden="true">
      {Array.from({ length: lines }, (_, line) => (
        <span key={line} />
      ))}
    </span>
  );
}
