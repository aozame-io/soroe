/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useId, useRef, useState, type ReactNode } from '#jsx';

import { IconButton } from '../button';
import { Calendar, RangeCalendar, type DateRange } from './calendar';
import { useLocale, useWords } from './context';
import { DateField } from './dateField';
import type { MonthProps } from './month';
import type { PartLabels } from './partsField';
import { AUTO, holdPopover } from './popup';

import s from './datePicker.module.css';

/** Here and not in icons.ts, which Soroe's own screens carry with them. */
const CALENDAR = {
  svg: '<rect x="2" y="3" width="12" height="11" rx="1"/><path d="M2 6.5h12M5 1.5v3M11 1.5v3"/>',
};

const NONE: PartLabels = {};

type OwnProps = {
  /** The name of the button that opens the calendar: `Open the calendar`. */
  openLabel?: string;
  invalid?: boolean;
  required?: boolean;
  disabled?: boolean;
  /** The names of the parts that are typed. Else the browser's words in that language. */
  partLabels?: PartLabels;
};

/** Fields with a button at the end that opens a calendar. */
function WithCalendar({
  openLabel: ownLabel,
  disabled,
  children,
  renderCalendar,
}: {
  openLabel: string | undefined;
  disabled: boolean;
  children: ReactNode;
  renderCalendar: (close: () => void) => ReactNode;
}) {
  const words = useWords();
  const openLabel = ownLabel ?? words.openCalendar;
  const id = useId();
  const popupRef = useRef<HTMLDivElement>(null);
  /** A calendar that opens again begins at what is chosen. */
  const [opened, setOpened] = useState(0);
  useEffect(() => {
    const panel = popupRef.current;
    if (panel === null) return undefined;
    return holdPopover(panel, 'start', (isOpen) => {
      if (isOpen) panel.querySelector<HTMLElement>('[data-day][tabindex="0"]')?.focus();
      else setOpened((count) => count + 1);
    });
  }, []);
  const close = (): void => {
    const panel = document.querySelector(`#${CSS.escape(id)}`);
    if (panel instanceof HTMLElement) panel.hidePopover();
  };
  const opener: Record<string, string> = { command: 'toggle-popover', commandfor: id };
  return (
    <span className={s['picker']}>
      <span className={s['fields']}>
        {children}
        <IconButton {...opener} icon={CALENDAR} label={openLabel} disabled={disabled} />
      </span>
      <div
        {...AUTO}
        ref={popupRef}
        className={s['popup']}
        id={id}
        role="dialog"
        aria-label={openLabel}
      >
        <div key={String(opened)}>{renderCalendar(close)}</div>
      </div>
    </span>
  );
}

export type DatePickerProps = MonthProps &
  OwnProps & {
    /** Given by a `FormField`. */
    id?: string;
    'aria-label'?: string;
    'aria-describedby'?: string | undefined;
    /** As `2026-12-22`. `undefined` while there is no whole date. */
    value: string | undefined;
    onChange: (value: string | undefined) => void;
    /** Its name in a form that is sent. */
    name?: string;
  };

/** A date to type, or to choose from a calendar. */
export function DatePicker(props: DatePickerProps) {
  const locale = useLocale(props.locale);
  const {
    id,
    openLabel,
    invalid = false,
    required = false,
    disabled = false,
    name,
    ...rest
  } = props;
  const {
    value,
    onChange,
    'aria-label': label,
    'aria-describedby': hint,
    partLabels = NONE,
    ...month
  } = rest;
  return (
    <WithCalendar
      openLabel={openLabel}
      disabled={disabled}
      renderCalendar={(close) => (
        <Calendar
          {...month}
          value={value}
          onChange={(day) => {
            onChange(day);
            close();
          }}
        />
      )}
    >
      <DateField
        {...(id === undefined ? {} : { id })}
        {...(name === undefined ? {} : { name })}
        {...{ value, onChange, invalid, required, disabled }}
        {...{ partLabels, locale }}
        min={month.min}
        max={month.max}
        aria-label={label}
        aria-describedby={hint}
      />
    </WithCalendar>
  );
}

export type DateRangePickerProps = MonthProps &
  OwnProps & {
    /** The names of the two fields: `['From', 'To']`. */
    endLabels?: readonly [string, string];
    hints?: readonly [string, string];
    value: DateRange;
    onChange: (value: DateRange) => void;
    'aria-describedby'?: string | undefined;
  };

/** Two dates to type, or to choose from one calendar. Say what they are for with a `Fieldset`. */
export function DateRangePicker(props: DateRangePickerProps) {
  const locale = useLocale(props.locale);
  const words = useWords();
  const { openLabel, invalid = false, required = false, disabled = false, ...rest } = props;
  const {
    value,
    onChange,
    endLabels = [words.from, words.to],
    hints,
    'aria-describedby': hint,
    partLabels = NONE,
    ...month
  } = rest;
  const { start, end } = value;
  const isTurned = start !== undefined && end !== undefined && start > end;
  const field = (key: 'start' | 'end', label: string): ReactNode => (
    <DateField
      {...{ required, disabled, partLabels, locale }}
      invalid={invalid || isTurned}
      min={month.min}
      max={month.max}
      aria-label={label}
      aria-describedby={hint}
      value={value[key]}
      onChange={(day) => onChange({ start, end, [key]: day })}
    />
  );
  return (
    <WithCalendar
      openLabel={openLabel}
      disabled={disabled}
      renderCalendar={(close) => (
        <RangeCalendar
          {...month}
          value={value}
          {...(hints === undefined ? {} : { hints })}
          onChange={(range) => {
            onChange(range);
            close();
          }}
        />
      )}
    >
      {field('start', endLabels[0])}
      <span aria-hidden="true">–</span>
      {field('end', endLabels[1])}
    </WithCalendar>
  );
}
