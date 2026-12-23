/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { cx } from '../../src/dom';
import { TextField } from '../field';
import { calendarOf } from './calendars';
import { localeTag, useGivenLocale } from './context';
import { typedDate, typedLocale } from './dateParts';
import { inputOf, keepTyped, type FieldEvent } from './input';
import { PartsField, type PartsProps } from './partsField';
import { typedTime } from './timeParts';
import { digitsIn, type Typing } from './typing';

import s from './dateField.module.css';

type Digits = ReturnType<typeof digitsIn>;
const known = new Map<string, { typing: Typing; digits: Digits }>();
/** What a locale has does not change, and is asked for with every letter that is typed. */
function once(key: string, locale: string, make: () => Typing) {
  const it = known.get(key) ?? { typing: make(), digits: digitsIn(locale) };
  known.set(key, it);
  return it;
}

/** The browser's own field, in the order of the user's own settings. */
function BrowserField({
  type,
  value,
  onChange,
  className,
  partLabels: _labels,
  ...props
}: PartsProps & { type: 'date' | 'time'; step?: number | undefined; autoComplete?: string }) {
  return (
    <TextField
      {...props}
      type={type}
      className={cx(s['date'], className)}
      value={value ?? ''}
      onInput={(e: FieldEvent) => {
        const input = inputOf(e);
        if (input === null) return;
        keepTyped(input);
        onChange(input.value === '' ? undefined : input.value);
      }}
    />
  );
}

export type DateFieldProps = PartsProps & {
  /**
   * The language and the country that say how the date is typed: `de-DE`. With `-u-ca-` also in which
   * calendar: `ja-JP-u-ca-japanese`. Left out, it is that of the provider. Without
   * either it is the browser's own field.
   */
  locale?: string;
  /** The browser's own field, in the order the user has set, with the picker a phone has for it. */
  native?: boolean;
  /** `bday` lets the browser fill in the birthday. */
  autoComplete?: 'bday' | 'off';
};

const BIRTHDAY = { year: 'bday-year', month: 'bday-month', day: 'bday-day' };

/**
 * A date to type, part by part. For a day that is known, such as a birthday. To look at the
 * weekdays, use `DatePicker`. The value is `2026-12-22` in every language.
 */
export function DateField(all: DateFieldProps) {
  const { locale: own, native = false, autoComplete = 'off', ...props } = all;
  const given = useGivenLocale();
  const locale = localeTag(own) ?? given;
  if (native || locale === undefined)
    return <BrowserField {...props} type="date" autoComplete={autoComplete} />;
  const typed = typedLocale(locale);
  const parts = once(`date ${typed}`, typed, () => typedDate(typed));
  // The browser knows the Gregorian birthday only
  const isFilled = autoComplete === 'bday' && calendarOf(typed) === 'gregory';
  return (
    <PartsField
      // What is typed so far is in the digits of the language: another one begins anew
      key={typed}
      {...props}
      {...parts}
      locale={typed}
      autoFill={isFilled ? BIRTHDAY : undefined}
    />
  );
}

export type TimeFieldProps = PartsProps & {
  /** The language and the country that say whether there are 12 or 24 hours. As in `DateField`. */
  locale?: string;
  /** The browser's own field, as in `DateField`. */
  native?: boolean;
  /** How far apart the times are, in seconds. Under 60, there are seconds in the field too. */
  step?: number;
};

/** A time of the day to type. The value is `09:30` in every language. */
export function TimeField(all: TimeFieldProps) {
  const { locale: own, native = false, step, ...props } = all;
  const given = useGivenLocale();
  const locale = localeTag(own) ?? given;
  if (native || locale === undefined) return <BrowserField {...props} type="time" step={step} />;
  const hasSeconds = step !== undefined && step < 60;
  const parts = once(`time ${String(hasSeconds)} ${locale}`, locale, () =>
    typedTime(locale, hasSeconds),
  );
  return <PartsField key={locale} {...props} {...parts} locale={locale} />;
}
