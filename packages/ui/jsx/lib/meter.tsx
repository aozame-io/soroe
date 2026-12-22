/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { cx } from '../../src/dom';
import { lookOf, type LookProps } from '../look';

import s from './meter.module.css';

export type MeterProps = Omit<LookProps, 'size'> & {
  /** What is measured, for screen readers. */
  label: string;
  value: number;
  min?: number;
  max: number;
  /** The value in words: `3 of 5 GB`. Say there, too, what the color says. */
  text: string;
  /** Whether it is getting too much, or too little. */
  tone?: 'neutral' | 'warning' | 'danger';
};

/** How much there is of something that has an end: storage, a quota. For work that goes on, `Progress`. */
export function Meter({ label, value, min = 0, max, text, tone = 'neutral', ...look }: MeterProps) {
  const now = Math.min(Math.max(value, min), max);
  return (
    <div {...lookOf(cx(s['meter'], tone !== 'neutral' && s[`is-${tone}`]), look)}>
      <svg
        className={s['bar']}
        viewBox="0 0 100 1"
        preserveAspectRatio="none"
        role="meter"
        aria-label={label}
        aria-valuenow={now}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuetext={text}
      >
        <rect width={max > min ? ((now - min) / (max - min)) * 100 : 0} height="1" />
      </svg>
      <span aria-hidden="true">{text}</span>
    </div>
  );
}
