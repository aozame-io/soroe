/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { lookOf, type LookProps } from '../look';

import s from './progress.module.css';

export type ProgressProps = Omit<LookProps, 'size'> & {
  /** What is going on, for screen readers. */
  label: string;
  value: number;
  max: number;
};

/** How much is done, when that is known. Else use `Spinner`. */
export function Progress({ label, value, max, ...look }: ProgressProps) {
  return <progress {...lookOf(s['progress'], look)} aria-label={label} value={value} max={max} />;
}

export type SpinnerProps = LookProps & { label?: string };

/** Something is going on. With `label` it speaks for itself; leave it out next to text that says it. */
export function Spinner({ label, ...look }: SpinnerProps) {
  const own = lookOf(s['spinner'], look);
  return label === undefined ? (
    <span {...own} aria-hidden="true" />
  ) : (
    <span {...own} role="img" aria-label={label} />
  );
}
