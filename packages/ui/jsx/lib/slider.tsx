/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ComponentProps } from '#jsx';

import { cx } from '../../src/dom';
import { lookOf, type LookProps } from '../look';
import { useLocale, useWords } from './context';
import { inputOf, type FieldEvent } from './input';
import { percent } from './percent';

import s from './slider.module.css';

type RangeProps = Omit<
  ComponentProps<'input'>,
  | 'type'
  | 'role'
  | 'list'
  | 'className'
  | 'size'
  | 'style'
  | 'value'
  | 'defaultValue'
  | 'onChange'
  | 'onInput'
  | 'min'
  | 'max'
  | 'step'
> &
  LookProps & {
    min?: number;
    max?: number;
    step?: number;
    /** The value in words, with its unit: `(value) => value + ' px'`. Shown, and read. */
    format?: (value: number) => string;
  };

/** The line, and the part of it that is chosen. `loaded` is how far a player has its data. */
export function Track({ from, to, loaded = 0 }: { from: number; to: number; loaded?: number }) {
  return (
    <svg className={s['track']} viewBox="0 0 100 1" preserveAspectRatio="none" aria-hidden="true">
      <rect width="100" height="1" />
      {loaded > to ? <rect className={s['loaded']} x={to} width={loaded - to} height="1" /> : null}
      <rect className={s['fill']} x={from} width={Math.max(0, to - from)} height="1" />
    </svg>
  );
}

/** Else the number alone, in the digits of the locale. */
function useFormat(own: RangeProps['format']): (value: number) => string {
  const locale = useLocale(undefined);
  return own ?? ((value) => value.toLocaleString(locale));
}

export type SliderProps = RangeProps & {
  value: number;
  onChange: (value: number) => void;
  /** Given by a `FormField`. */
  invalid?: boolean;
};

/**
 * A value where about right is enough. Give it an `id` with a `<label>`, or an `aria-label`. For an
 * exact one use `NumberField`.
 */
export function Slider({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  format: own,
  invalid = false,
  size,
  accent,
  className,
  style,
  ...props
}: SliderProps) {
  const format = useFormat(own);
  return (
    <span {...lookOf(s['slider'], { size, accent, className, style })}>
      <span className={s['rail']}>
        <Track from={0} to={percent(value, min, max)} />
        <input
          {...props}
          className={s['input']}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-valuetext={format(value)}
          aria-invalid={invalid ? 'true' : undefined}
          onInput={(e: FieldEvent) => onChange(Number(inputOf(e)?.value))}
        />
      </span>
      <span className={s['value']} aria-hidden="true">
        {format(value)}
      </span>
    </span>
  );
}

export type RangeSliderProps = Omit<RangeProps, 'id' | 'aria-label'> & {
  /** What the range is of, for screen readers. */
  label: string;
  /** The names of its two ends: `['From', 'To']`. */
  endLabels?: readonly [string, string];
  value: readonly [number, number];
  onChange: (value: [number, number]) => void;
};

/** A range between two values. One end does not go past the other. */
export function RangeSlider({
  label,
  endLabels,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  format: own,
  size,
  accent,
  className,
  style,
  ...props
}: RangeSliderProps) {
  const format = useFormat(own);
  const words = useWords();
  const [low, high] = value;
  const move = (e: FieldEvent, end: 0 | 1): void => {
    const input = inputOf(e);
    if (input === null) return;
    const to = Number(input.value);
    const next = end === 0 ? Math.min(to, high) : Math.max(to, low);
    // Also when the value stays the same, and nothing is drawn again
    input.value = String(next);
    onChange(end === 0 ? [next, high] : [low, next]);
  };
  const ends = [0, 1] as const;
  return (
    <span
      {...lookOf(s['slider'], { size, accent, className, style })}
      role="group"
      aria-label={label}
    >
      <span className={s['rail']}>
        <Track from={percent(low, min, max)} to={percent(high, min, max)} />
        {ends.map((end) => (
          <input
            key={end}
            {...props}
            className={cx(
              s['input'],
              s['is-end'],
              // Both at the far end: the lower one has to be the one that can be taken back
              end === 0 && percent(low, min, max) > 50 && s['is-over'],
            )}
            type="range"
            min={min}
            max={max}
            step={step}
            value={value[end]}
            aria-label={(endLabels ?? [words.from, words.to])[end]}
            aria-valuetext={format(value[end])}
            onInput={(e: FieldEvent) => move(e, end)}
          />
        ))}
      </span>
      <span className={s['value']} aria-hidden="true">
        {format(low)} – {format(high)}
      </span>
    </span>
  );
}
