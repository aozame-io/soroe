/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { StarIcon } from '#icons';
import { useId } from '#jsx';

import { lookOf, type LookProps } from '../look';
import { useWords } from './context';
import { inputOf, type FieldEvent } from './input';

import s from './rating.module.css';

export type RatingProps = LookProps & {
  /** What is rated, for screen readers: `Your rating`. */
  label: string;
  /** How many stars are chosen. In a view that only shows it, halves and the like are drawn too. */
  value?: number;
  /** The stars it starts with, where the browser keeps the value: a form without client JavaScript. */
  defaultValue?: number;
  onChange?: (value: number) => void;
  /** How many stars there are. */
  max?: number;
  /** The name it is sent under in a form. Without one it is not sent. */
  name?: string;
  /** Only shows a rating, as one picture with its value in words. */
  readOnly?: boolean;
  disabled?: boolean;
};

const countUp = (max: number): number[] => Array.from({ length: max }, (_, i) => i + 1);

/** How much of star `n` is filled for a value, from 0 to 1. */
const filled = (value: number, n: number): number => Math.min(Math.max(value - (n - 1), 0), 1);

/**
 * A rating in stars. Each star is a radio button, so the arrow keys and a form work as they do for
 * any other choice. With `readOnly` it shows a rating somebody else gave.
 */
export function Rating({
  label,
  value,
  defaultValue,
  onChange,
  max = 5,
  name,
  readOnly = false,
  disabled = false,
  ...look
}: RatingProps) {
  const words = useWords();
  const ownName = useId();
  if (readOnly) {
    const now = Math.min(Math.max(value ?? defaultValue ?? 0, 0), max);
    return (
      <span
        {...lookOf(s['rating'], look)}
        role="img"
        aria-label={`${label}: ${words.outOf(now, max)}`}
      >
        {countUp(max).map((n) => (
          <span key={n} className={s['star']}>
            <StarIcon />
            <span className={s['part']} style={{ width: `${String(filled(now, n) * 100)}%` }}>
              <StarIcon />
            </span>
          </span>
        ))}
      </span>
    );
  }
  return (
    <span {...lookOf(s['rating'], look)} role="radiogroup" aria-label={label}>
      {countUp(max).map((n) => (
        <label key={n} className={s['star']}>
          <input
            className={s['input']}
            type="radio"
            // Radio buttons are one group by their name. Without a name of the app's, they get one,
            // and belong to no form (a `form` that is not there), so that nothing is sent
            name={name ?? ownName}
            form={name === undefined ? ownName : undefined}
            value={n}
            aria-label={words.outOf(n, max)}
            disabled={disabled}
            {...(value === undefined
              ? { defaultChecked: n === defaultValue }
              : { checked: n === Math.round(value) })}
            onChange={(e: FieldEvent) => {
              if (inputOf(e)?.checked === true) onChange?.(n);
            }}
          />
          <StarIcon />
        </label>
      ))}
    </span>
  );
}
