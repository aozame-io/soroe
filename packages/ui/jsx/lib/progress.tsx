/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { lookOf, type LookProps } from '../look';

import s from './progress.module.css';

export type ProgressProps = Omit<LookProps, 'size'> & {
  /** What is going on, for screen readers. With `text`, it is also shown over the bar. */
  label: string;
  value: number;
  max: number;
  /** The value in words, shown over the bar beside the label: `12 of 30`, `40%`. */
  text?: string;
};

/** How much is done, when that is known. Else use `Spinner`. */
export function Progress({ label, value, max, text, ...look }: ProgressProps) {
  const bar = { 'aria-label': label, value, max };
  if (text === undefined) return <progress {...lookOf(s['progress'], look)} {...bar} />;
  return (
    <div {...lookOf(s['with-text'], look)}>
      {/* The bar says both to screen readers */}
      <span className={s['words']} aria-hidden="true">
        <span>{label}</span>
        <span className={s['amount']}>{text}</span>
      </span>
      <progress className={s['progress']} {...bar} aria-valuetext={text} />
    </div>
  );
}

/** The ring alone, for the eye: also the face of a `Timer`, where it is large and its line `thin`. It fills its box. */
export function Ring({ value, max, thin = false }: { value: number; max: number; thin?: boolean }) {
  const empty = value <= 0 || max <= 0;
  return (
    <svg
      className={cx(s['dial'], thin && s['is-thin'], empty && s['is-empty'])}
      viewBox="0 0 36 36"
      aria-hidden="true"
    >
      <circle className={s['ring']} cx="18" cy="18" r="15" />
      <circle
        className={s['arc']}
        cx="18"
        cy="18"
        r="15"
        pathLength="100"
        // In `style`: the three frameworks write the attribute of an SVG in different ways
        style={{ strokeDasharray: `${String(max > 0 ? (value / max) * 100 : 0)} 100` }}
      />
    </svg>
  );
}

export type ProgressCircleProps = Omit<LookProps, 'size'> & {
  /** What is going on, for screen readers. */
  label: string;
  value: number;
  max: number;
  /** `l` has room for a few characters in its middle. */
  size?: 'm' | 'l';
  /** In the middle of an `l` one, for the eye: `70%`. Screen readers get the value itself. */
  children?: ReactNode;
};

/** How much is done, as a ring: where a bar has no room, as in a card or a row. */
export function ProgressCircle({
  label,
  value,
  max,
  size = 'm',
  children,
  ...look
}: ProgressCircleProps) {
  const now = Math.min(Math.max(value, 0), max);
  return (
    <span
      {...lookOf(cx(s['circle'], size === 'l' && s['is-l']), look)}
      role="progressbar"
      aria-label={label}
      aria-valuenow={now}
      aria-valuemin={0}
      aria-valuemax={max}
    >
      <Ring value={now} max={max} />
      {size === 'l' && children !== undefined && (
        <span className={s['inside']} aria-hidden="true">
          {children}
        </span>
      )}
    </span>
  );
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
