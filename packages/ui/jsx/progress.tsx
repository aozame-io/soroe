/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import s from '../src/progress.module.css';

export type ProgressProps = {
  /** What is going on, for screen readers. */
  label: string;
  value: number;
  max: number;
};

/** How much is done, when that is known. Else use `Spinner`. */
export function Progress({ label, value, max }: ProgressProps) {
  return <progress className={s['progress']} aria-label={label} value={value} max={max} />;
}

/** Something is going on. With `label` it speaks for itself; leave it out next to text that says it. */
export function Spinner({ label }: { label?: string }) {
  return label === undefined ? (
    <span className={s['spinner']} aria-hidden="true" />
  ) : (
    <span className={s['spinner']} role="img" aria-label={label} />
  );
}
