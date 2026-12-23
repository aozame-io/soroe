/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useMemo, useState, WRITES_SELECT_VALUE } from '#jsx';

import { cx } from '../../src/dom';
import { Select, type SelectProps } from '../field';
import { lookOf, type LookProps } from '../look';
import { useLocale } from './context';
import { FormValue } from './formValue';
import type { FieldEvent } from './input';
import { monthWords, partsOfMonth, timesBetween, timeWords, yearsBetween } from './timeSteps';

import s from './timeSelect.module.css';

/** React and Preact mark the chosen option themselves, and React warns when a caller does. */
const chosen = (isChosen: boolean): boolean | undefined =>
  WRITES_SELECT_VALUE ? undefined : isChosen;
const valueOf = (e: FieldEvent): string =>
  e.currentTarget instanceof HTMLSelectElement ? e.currentTarget.value : '';

export type TimeSelectProps = Omit<
  SelectProps,
  'children' | 'value' | 'defaultValue' | 'min' | 'max' | 'multiple' | 'role'
> & {
  /** The chosen time, as `09:30` in every language. Left out, the list keeps it itself. */
  value?: string;
  /** The time that is chosen at first, where the app does not keep it. */
  defaultValue?: string;
  /** The first and the last time of the list: `09:00`, `18:00`. */
  min?: string;
  max?: string;
  /** How far apart the times are, in minutes. */
  step?: number;
  /** Shown while no time is chosen: `Choose a time`. Without it, the first time is chosen. */
  placeholder?: string;
  /** The language and the country that say whether there are 12 or 24 hours. */
  locale?: string;
};

/**
 * A time of the day out of a list of the browser: an opening hour, a slot to book. For any time to
 * the minute, use `TimeField`. Give it an `id` with a `<label>`, or an `aria-label`.
 */
export function TimeSelect({
  value,
  defaultValue,
  min = '00:00',
  max = '23:59',
  step = 30,
  placeholder,
  locale: given,
  ...props
}: TimeSelectProps) {
  const locale = useLocale(given);
  const words = useMemo(() => timeWords(locale), [locale]);
  const times = useMemo(() => timesBetween(min, max, step), [min, max, step]);
  // Where the app does not keep it, it is kept here: Preact knows no `defaultValue` of a list
  const [own, setOwn] = useState(defaultValue ?? '');
  const now = value ?? own;
  const { onChange } = props;
  return (
    <Select
      {...props}
      value={now}
      onChange={(e: FieldEvent & Parameters<NonNullable<typeof onChange>>[0]) => {
        setOwn(valueOf(e));
        onChange?.(e);
      }}
    >
      {placeholder === undefined ? null : (
        <option value="" selected={chosen(now === '')}>
          {placeholder}
        </option>
      )}
      {times.map((time) => (
        <option key={time} value={time} selected={chosen(time === now)}>
          {words(time)}
        </option>
      ))}
    </Select>
  );
}

export type MonthSelectProps = LookProps & {
  /** Given by a `FormField`, whose label then names both lists. */
  id?: string;
  'aria-label'?: string | undefined;
  'aria-describedby'?: string | undefined;
  invalid?: boolean;
  required?: boolean;
  disabled?: boolean;
  /** Its name in a form that is sent, with the value as in `value`. */
  name?: string;
  /** The chosen month, as `2026-03` in every language. Undefined while one of the two is not chosen. */
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  /** The first and the last month to choose: `2020-01`, `2030-12`. Their years are the list of years. */
  min: string;
  max: string;
  /** The language that says the names of the months, and whether the year comes first. */
  locale?: string;
};

/**
 * A month of a year, from two lists of the browser: the month a card ends, a month to report on. For
 * a day, use `DatePicker`.
 */
export function MonthSelect({
  id,
  invalid = false,
  required = false,
  disabled = false,
  name,
  value,
  onChange,
  min,
  max,
  locale: own,
  size,
  accent,
  className,
  style,
  ...props
}: MonthSelectProps) {
  const locale = useLocale(own);
  const words = useMemo(() => monthWords(locale), [locale]);
  // What is chosen while the other of the two is not
  const [half, setHalf] = useState(() => partsOfMonth(value));
  const now = value === undefined ? half : partsOfMonth(value);
  const choose = (part: 'year' | 'month', next: string): void => {
    const all = { ...now, [part]: next };
    setHalf(all);
    onChange(all.year === '' || all.month === '' ? undefined : `${all.year}-${all.month}`);
  };
  const label = props['aria-label'];
  const order = words.isYearFirst ? (['year', 'month'] as const) : (['month', 'year'] as const);
  const shared = (part: 'year' | 'month') => ({
    id: order[0] === part ? id : undefined,
    'aria-label': cx(words.names[part], label),
    'aria-labelledby':
      id === undefined || label !== undefined ? undefined : `${id}-${part} ${id}-label`,
    'aria-describedby': order[0] === part ? props['aria-describedby'] : undefined,
    invalid,
    required,
    disabled,
    size,
    accent,
    value: now[part],
    onChange: (e: FieldEvent) => choose(part, valueOf(e)),
  });
  const outOfRange = (month: string): boolean => {
    const at = `${now.year}-${month}`;
    return now.year !== '' && (at < min || at > max);
  };
  const lists = {
    year: (
      <Select key="year" {...shared('year')}>
        <option value="" selected={chosen(now.year === '')}>
          {words.names.year}
        </option>
        {yearsBetween(min, max).map((year) => (
          <option key={year} value={String(year)} selected={chosen(String(year) === now.year)}>
            {words.year(year)}
          </option>
        ))}
      </Select>
    ),
    month: (
      <Select key="month" {...shared('month')}>
        <option value="" selected={chosen(now.month === '')}>
          {words.names.month}
        </option>
        {words.months.map((title, i) => {
          const month = String(i + 1).padStart(2, '0');
          return (
            <option
              key={month}
              value={month}
              disabled={outOfRange(month)}
              selected={chosen(month === now.month)}
            >
              {title}
            </option>
          );
        })}
      </Select>
    ),
  };
  return (
    <span {...lookOf(s['month-select'], { className, style })}>
      {order.map((part) => {
        const list = lists[part];
        // Named by itself and by the label of the field: "Month, Card ends"
        return id === undefined || label !== undefined ? (
          list
        ) : (
          <span
            key={part}
            id={`${id}-${part}`}
            className={s['named']}
            aria-label={words.names[part]}
          >
            {list}
          </span>
        );
      })}
      <FormValue name={name} value={value ?? ''} disabled={disabled} />
    </span>
  );
}
