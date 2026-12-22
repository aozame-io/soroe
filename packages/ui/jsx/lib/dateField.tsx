/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ComponentProps } from '#jsx';

import { cx } from '../../src/dom';
import { TextField } from '../field';
import { inputOf, keepTyped, type FieldEvent } from './input';

import s from './dateField.module.css';

export type DateFieldProps = Omit<
  ComponentProps<'input'>,
  'type' | 'role' | 'list' | 'value' | 'onChange' | 'onInput' | 'min' | 'max'
> & {
  invalid?: boolean;
  /** As `2026-12-22`. `undefined` while it is empty, or not yet a whole date. */
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  min?: string | undefined;
  max?: string | undefined;
};

const report =
  (onChange: DateFieldProps['onChange']) =>
  (e: FieldEvent): void => {
    const input = inputOf(e);
    if (input === null) return;
    keepTyped(input);
    const { value } = input;
    onChange(value === '' ? undefined : value);
  };

/**
 * A date to type, part by part: the browser's own field, in the order of the user's own settings.
 * For a day that is far away, such as a birthday. To look at the weekdays, use `DatePicker`.
 */
export function DateField({ value, onChange, className, ...props }: DateFieldProps) {
  return (
    <TextField
      {...props}
      type="date"
      className={cx(s['date'], className)}
      value={value ?? ''}
      onInput={report(onChange)}
    />
  );
}

export type TimeFieldProps = DateFieldProps & {
  /** How far apart the times are, in seconds. Under 60, there are seconds in the field too. */
  step?: number;
};

/** A time of the day to type, as `09:30`: the browser's own field, with 12 or 24 hours as the user has it. */
export function TimeField({ value, onChange, className, ...props }: TimeFieldProps) {
  return (
    <TextField
      {...props}
      type="time"
      className={cx(s['date'], className)}
      value={value ?? ''}
      onInput={report(onChange)}
    />
  );
}
