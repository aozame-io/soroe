/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useLocale } from '#soroe-ui';

import { cx, styleOf } from './cx';
import {
  colorOf,
  namedEvery,
  STEPS,
  stepOf,
  writerOf,
  type ChartColor,
  type ChartFormat,
} from './data';
import { Numbers } from './numbers';
import { busyOf, isShown, stateOf, type StateProps } from './state';
import { useQuiet } from './useQuiet';

// The chart colors, which are no class
import './colors.module.css';
import s from './heatmap.module.css';

export type HeatmapRow = {
  /** Its name, at the start of the line: `Mon`. */
  label: string;
  /** One number for each column, in their order. `null` is a gap: nothing was counted. */
  values: readonly (number | null)[];
};

export type HeatmapProps = StateProps & {
  /** What the chart shows, in a few words: its name for screen readers, and the caption of its table. */
  label: string;
  /** The names of the columns, from start to end: the hours of a day. */
  columns: readonly string[];
  /** From top to bottom: the days of a week. */
  rows: readonly HeatmapRow[];
  /** How numbers are written: options of `Intl.NumberFormat`, or a function. */
  format?: ChartFormat;
  /** The number with the lightest color. Left out, the smallest there is. */
  min?: number;
  /** The number with the strongest color. Left out, the largest there is. */
  max?: number;
  /** One of the eight chart colors by its number, or any CSS color. Left out, the first. */
  color?: ChartColor;
  /** `false` takes away the link that opens the numbers as a table. Screen readers get the table either way. */
  table?: boolean;
  /** The heading of the first column of the table: what the rows are, such as `Day`. */
  rowLabel?: string;
  /** The words of the link to the table. Left out: "Data table", in English, Japanese or Chinese. */
  tableLabel?: string;
  /** A locale for the numbers, such as `de-DE`. Left out, that of `UiProvider`, then of the page. */
  locale?: string;
  /** For its place on the page, such as the width. */
  className?: string | undefined;
};

/** Up to this many names of columns are written, and half of them in a narrow place. */
const NAMES = 12;

/**
 * Where two things meet, by color: orders by weekday and hour, sign-ups by month and week they came
 * back. The stronger the color, the larger the number, in five steps. For patterns; the exact numbers
 * show when the pointer is on a field, and are in the table below.
 */
export function Heatmap({
  label,
  columns,
  rows,
  format,
  min,
  max,
  color,
  table = true,
  rowLabel,
  tableLabel,
  className,
  empty,
  ...own
}: HeatmapProps) {
  const locale = useLocale(own.locale);
  const figureRef = useQuiet(s['is-quiet']);
  const isNone = rows.length === 0 || columns.length === 0;
  const state = stateOf(own, isNone);
  const about = {
    className: cx(s['heatmap'], className),
    'aria-label': label,
    'aria-busy': busyOf(own),
    style: styleOf({ '--mark': colorOf(color, 0), '--columns': String(columns.length) }),
  };
  if (isNone && (state !== null || isShown(empty)))
    return (
      <figure ref={figureRef} {...about}>
        {state ?? empty}
      </figure>
    );

  const write = writerOf(locale, format);
  const values = rows.map((row) =>
    columns.map((_, at) => {
      const value = row.values[at] ?? null;
      return value !== null && Number.isFinite(value) ? value : null;
    }),
  );
  const known = values.flat().filter((value) => value !== null);
  const low = min ?? (known.length === 0 ? 0 : Math.min(...known));
  const high = max ?? (known.length === 0 ? 0 : Math.max(...known));
  const [every, everyNarrow] = [
    namedEvery(columns.length, NAMES),
    namedEvery(columns.length, NAMES / 2),
  ];
  return (
    <figure ref={figureRef} {...about}>
      <div className={s['plot']} aria-hidden="true">
        {rows.map(({ label: name }, row) => (
          // oxlint-disable-next-line react/no-array-index-key -- two rows may have the same name
          <div key={row} className={s['row']}>
            <span className={s['name']}>{name}</span>
            {columns.map((column, at) => {
              const value = values[row]?.[at] ?? null;
              return (
                <span
                  // oxlint-disable-next-line react/no-array-index-key -- two columns may have the same name
                  key={at}
                  className={cx(
                    s['field'],
                    value === null ? s['is-gap'] : s[`is-${stepOf(value, low, high)}`],
                    at >= columns.length / 2 && s['is-end'],
                  )}
                >
                  <span className={s['tip']}>
                    <span className={s['tip-title']}>{`${name}, ${column}`}</span>
                    <span className={s['tip-value']}>{value === null ? '–' : write(value)}</span>
                  </span>
                </span>
              );
            })}
          </div>
        ))}
        <div className={s['row']}>
          <span />
          {columns.map((column, at) => (
            <span
              // oxlint-disable-next-line react/no-array-index-key -- two columns may have the same name
              key={at}
              className={cx(s['column'], at % everyNarrow !== 0 && s['is-extra'])}
            >
              {at % every === 0 ? column : ''}
            </span>
          ))}
        </div>
      </div>
      <div className={s['scale']} aria-hidden="true">
        {write(low)}
        {Array.from({ length: STEPS }, (_, at) => (
          <span key={at} className={cx(s['sample'], s[`is-${at + 1}`])} />
        ))}
        {write(high)}
      </div>
      <Numbers
        isOpenable={table}
        xLabel={rowLabel}
        names={rows.map(({ label: name }) => name)}
        series={columns.map((name, at) => ({ key: String(at), label: name }))}
        {...{ label, tableLabel, locale, values, write }}
      />
      {state}
    </figure>
  );
}
