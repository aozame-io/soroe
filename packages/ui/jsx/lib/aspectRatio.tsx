/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import { cx } from '../../src/dom';

import s from './aspectRatio.module.css';

export type AspectRatioProps = {
  /** Width by height: `16 / 9`, `1`. */
  ratio?: number;
  /** One picture, video, map or frame. It fills the box, and is cut where it does not fit. */
  children: ReactNode;
  /** For its place on the page, such as the width. */
  className?: string | undefined;
};

/**
 * A box that keeps its shape at any width, so that the page does not jump when a picture or a video
 * arrives.
 */
export function AspectRatio({ ratio = 16 / 9, children, className }: AspectRatioProps) {
  return (
    <div className={cx(s['aspect'], className)} style={{ aspectRatio: String(ratio) }}>
      {children}
    </div>
  );
}
