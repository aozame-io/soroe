/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useRef, type ReactElement } from '#jsx';
import { useLocale } from '#soroe-ui';

import { cx, styleOf } from './cx';
import {
  axisWriterOf,
  colorOf,
  namedEvery,
  nameOf,
  tableWordOf,
  valuesOf,
  writerOf,
  type ChartFormat,
  type ChartRow,
  type ChartSeries,
} from './data';
import { placeOf, type Scale } from './scale';

// The chart colors, which are no class
import './colors.module.css';
import s from './chart.module.css';

/** What both the bar chart and the line chart take. */
export type ChartProps = {
  /** What the chart shows, in a few words: its name for screen readers, and the caption of its table. */
  label: string;
  /** One row for each place along the horizontal axis, in order. */
  data: readonly ChartRow[];
  /** The key of the name of a row: `day` for `{ day: 'Mon', orders: 12 }`. */
  x: string;
  /** What is drawn: for each series the key of its numbers, and its name. */
  series: readonly ChartSeries[];
  /** How numbers are written: options of `Intl.NumberFormat` such as `{ style: 'percent' }`, or a function. */
  format?: ChartFormat;
  /** Where the value axis starts. Left out, at zero, or below it when there are negative numbers. */
  min?: number;
  /** Where the value axis ends. Left out, at a round number above the largest value. */
  max?: number;
  /** The height of the plot in pixels, without the legend and the names. Left out, 200. */
  height?: number;
  /** The names of the series above the plot. Left out, they are there when there are two or more. */
  legend?: boolean;
  /** `false` takes away the link that opens the numbers as a table. Screen readers get the table either way. */
  table?: boolean;
  /** The heading of the first column of the table: what `x` is, such as `Day`. */
  xLabel?: string;
  /** The words of the link to the table. Left out: "Data table", in English, Japanese or Chinese. */
  tableLabel?: string;
  /** A locale for the numbers, such as `de-DE`. Left out, that of `UiProvider`, then of the page. */
  locale?: string;
  /** For its place on the page, such as the width. */
  className?: string | undefined;
};

/** The numbers of the chart, for those who do not see the plot or want to read exact values. */
function DataTable({
  label,
  xLabel,
  names,
  series,
  values,
  write,
}: {
  label: string;
  xLabel: string | undefined;
  names: readonly string[];
  series: readonly ChartSeries[];
  values: readonly (readonly (number | null)[])[];
  write: (value: number) => string;
}) {
  return (
    <table className={s['table']}>
      <caption className={s['hidden']}>{label}</caption>
      <thead>
        <tr>
          {xLabel === undefined ? (
            // oxlint-disable-next-line jsx-a11y/control-has-associated-label -- the corner above the names, when what they are is not said
            <td className={cx(s['cell'], s['is-name'])} />
          ) : (
            <th scope="col" className={cx(s['cell'], s['is-name'], s['is-head'])}>
              {xLabel}
            </th>
          )}
          {series.map(({ key, label: name }) => (
            <th key={key} scope="col" className={cx(s['cell'], s['is-head'])}>
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {names.map((name, row) => (
          // oxlint-disable-next-line react/no-array-index-key -- two rows may have the same name
          <tr key={row}>
            <th scope="row" className={cx(s['cell'], s['is-name'])}>
              {name}
            </th>
            {series.map(({ key }, at) => {
              const value = values[row]?.[at] ?? null;
              return (
                <td key={key} className={s['cell']}>
                  {value === null ? '' : write(value)}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export type FrameProps = Omit<ChartProps, 'min' | 'max'> & {
  scale: Scale;
  /** The mark in the legend and in the hover. */
  mark: 'bar' | 'line';
  /** What is drawn once for the whole plot, under the columns. */
  under?: ReactElement | undefined;
  /** What is drawn at each place: the bars of a row, or the points of the lines. */
  renderColumn: (row: number) => ReactElement;
};

/** Up to this many names fit under a plot, and half of them under a narrow one. */
const NAMES = 12;

/**
 * Everything around the marks: the legend, the value axis, the names, the numbers on hover and the
 * table. The hover is CSS only, so a chart drawn on a server needs no script.
 */
export function Frame({
  label,
  data,
  x,
  series,
  format,
  height = 200,
  legend = series.length > 1,
  table = true,
  xLabel,
  tableLabel,
  className,
  scale,
  mark,
  under,
  renderColumn,
  ...own
}: FrameProps) {
  const locale = useLocale(own.locale);
  const figureRef = useRef<HTMLElement>(null);
  // What shows on hover has to go away without moving the pointer (WCAG 1.4.13)
  useEffect(() => {
    const figure = figureRef.current;
    const quiet = s['is-quiet'];
    if (figure === null || quiet === undefined) return undefined;
    const hide = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && figure.matches(':hover')) figure.classList.add(quiet);
    };
    const show = (): void => figure.classList.remove(quiet);
    document.addEventListener('keydown', hide);
    figure.addEventListener('pointerleave', show);
    return () => {
      document.removeEventListener('keydown', hide);
      figure.removeEventListener('pointerleave', show);
    };
  }, []);

  const write = writerOf(locale, format);
  const writeAxis = axisWriterOf(locale, format, scale);
  const names = data.map((row) => nameOf(row, x));
  const values = valuesOf(data, series);
  const colors = series.map(({ color }, at) => colorOf(color, at));
  const [every, everyNarrow] = [
    namedEvery(names.length, NAMES),
    namedEvery(names.length, NAMES / 2),
  ];
  const key = (at: number): ReactElement => (
    <span
      className={cx(s['key'], mark === 'line' && s['is-line'])}
      style={styleOf({ '--mark': colors[at] ?? '' })}
    />
  );
  const numbers = (
    <DataTable
      label={label}
      xLabel={xLabel}
      names={names}
      series={series}
      values={values}
      write={write}
    />
  );
  return (
    <figure
      ref={figureRef}
      className={cx(s['chart'], className)}
      aria-label={label}
      style={styleOf({ '--plot-height': `${height}px` })}
    >
      {legend ? (
        <ul className={s['legend']}>
          {series.map(({ key: id, label: name }, at) => (
            <li key={id} className={s['entry']}>
              {key(at)}
              {name}
            </li>
          ))}
        </ul>
      ) : null}
      <div className={s['body']} aria-hidden="true">
        <div className={s['axis']}>
          {scale.ticks.map((tick) => (
            <span key={tick} className={s['tick']}>
              {writeAxis(tick)}
            </span>
          ))}
        </div>
        <div className={s['plot']}>
          {scale.ticks.map((tick) => (
            <span
              key={tick}
              className={cx(s['rule'], tick === 0 && s['is-zero'])}
              style={{ bottom: `${placeOf(scale, tick)}%` }}
            />
          ))}
          {under}
          <div className={s['columns']}>
            {names.map((name, row) => (
              <div
                // oxlint-disable-next-line react/no-array-index-key -- two rows may have the same name
                key={row}
                className={cx(
                  s['column'],
                  mark === 'line' && s['has-line'],
                  row >= names.length / 2 && s['is-end'],
                )}
              >
                {renderColumn(row)}
                <div className={s['tip']}>
                  <div className={s['tip-title']}>{name}</div>
                  {series.map(({ key: id, label: seriesName }, at) => {
                    const value = values[row]?.[at] ?? null;
                    return (
                      <div key={id} className={s['tip-row']}>
                        {key(at)}
                        <span>{seriesName}</span>
                        <span className={s['tip-value']}>
                          {value === null ? '–' : write(value)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className={s['names']}>
          {names.map((name, row) => (
            <span
              // oxlint-disable-next-line react/no-array-index-key -- two rows may have the same name
              key={row}
              className={cx(s['name'], row % everyNarrow !== 0 && s['is-extra'])}
            >
              {row % every === 0 ? name : ''}
            </span>
          ))}
        </div>
      </div>
      {table ? (
        <details>
          <summary className={s['summary']}>{tableLabel ?? tableWordOf(locale)}</summary>
          {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a wide table can be moved with the keyboard too */}
          <div className={s['scroll']} role="region" aria-label={label} tabIndex={0}>
            {numbers}
          </div>
        </details>
      ) : (
        <div className={s['hidden']}>{numbers}</div>
      )}
    </figure>
  );
}
