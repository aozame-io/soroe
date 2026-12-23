/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import { cx } from '../../src/dom';

import s from './buttonGroup.module.css';

export type ButtonGroupProps = {
  /** What the buttons have in common, for screen readers: `Text style`. */
  label?: string;
  /** `Button`s, `ButtonLink`s, `ToggleButton`s or a `MenuButton`. */
  children: ReactNode;
  /** For its place on the page. */
  className?: string | undefined;
};

/**
 * Buttons that belong to one thing, joined into one shape: save and its other ways, back and
 * forward. To choose one of several, use `SegmentedControl`.
 */
export function ButtonGroup({ label, children, className }: ButtonGroupProps) {
  return (
    <div className={cx(s['button-group'], className)} role="group" aria-label={label}>
      {children}
    </div>
  );
}
