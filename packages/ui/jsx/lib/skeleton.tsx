/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import s from './skeleton.module.css';

export type SkeletonProps = {
  /** How many lines of text will be here. */
  lines?: number;
};

/**
 * The shape of what is being loaded, so that the page does not jump. It says nothing to screen
 * readers: put a `Spinner` with a `label`, or `aria-busy` on what changes, beside it.
 */
export function Skeleton({ lines = 1 }: SkeletonProps) {
  return (
    <span className={s['skeleton']} aria-hidden="true">
      {Array.from({ length: lines }, (_, line) => (
        <span key={line} />
      ))}
    </span>
  );
}
