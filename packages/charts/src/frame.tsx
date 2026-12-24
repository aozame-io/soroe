/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactElement, ReactNode } from '#jsx';
import { useLocale } from '#soroe-ui';

import { cx, styleOf } from './cx';
import {
  axisWriterOf,
  colorOf,
  namedEvery,
  nameOf,
  valuesOf,
  writerOf,
  type ChartFormat,
  type ChartMark,
  type ChartRow,
  type ChartSeries,
} from './data';
import { Numbers } from './numbers';
import { placeOf, type Scale } from './scale';
import { isShown, stateOf } from './state';
import { useQuiet } from './useQuiet';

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
  /** Lines across the plot at a number that matters, such as a goal. The value axis reaches them, unless `min` or `max` leave them out. */
  marks?: readonly ChartMark[];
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
  /**
   * The numbers are on their way: `true`, or the words to say it with. With no rows yet, the words
   * are where the plot will be, as high as it. With some, they stay, and the words are below.
   */
  loading?: boolean | string | undefined;
  /** The numbers could not be fetched: the sentence for the user. It counts before `loading`. */
  error?: ReactNode;
  /** Shows `Try again` beside the `error`, and is called when it is pressed. */
  onRetry?: (() => void) | undefined;
  /** What shows in place of the plot when there is no row, and nothing is loading or failed. */
  empty?: ReactNode;
  /** A locale for the numbers, such as `de-DE`. Left out, that of `UiProvider`, then of the page. */
  locale?: string;
  /** For its place on the page, such as the width. */
  className?: string | undefined;
};

export type FrameProps = Omit<ChartProps, 'min' | 'max'> & {
  scale: Scale;
  /** The mark in the legend and in the hover. */
  mark: 'bar' | 'line';
  /** What is drawn once for the whole plot, under the columns. */
  under?: ReactElement | undefined;
  /** What is drawn at each place: the bars of a row, or the points of the lines. */
  renderColumn: (row: number) => ReactElement;
};

const NO_MARKS: readonly ChartMark[] = [];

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
  marks: given = NO_MARKS,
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
  empty,
  ...own
}: FrameProps) {
  const locale = useLocale(own.locale);
  const figureRef = useQuiet(s['is-quiet']);
  const hasRows = data.length > 0;
  const state = stateOf(own, !hasRows);
  const about = {
    className: cx(s['chart'], className),
    'aria-label': label,
    'aria-busy': isShown(own.loading) && !isShown(own.error) ? ('true' as const) : undefined,
    style: styleOf({ '--plot-height': `${height}px` }),
  };
  if (!hasRows && (state !== null || isShown(empty)))
    return (
      <figure ref={figureRef} {...about}>
        <div className={s['none']}>{state ?? empty}</div>
      </figure>
    );

  const write = writerOf(locale, format);
  const writeAxis = axisWriterOf(locale, format, scale);
  const names = data.map((row) => nameOf(row, x));
  const values = valuesOf(data, series);
  const marks = given.filter(({ value }) => Number.isFinite(value));
  const colors = series.map(({ color }, at) => colorOf(color, at));
  const [every, everyNarrow] = [
    namedEvery(names.length, NAMES),
    namedEvery(names.length, NAMES / 2),
  ];
  const key = (at: number): ReactElement => (
    <span
      className={cx(
        s['key'],
        mark === 'line' && s['is-line'],
        mark === 'line' && series[at]?.dashed === true && s['is-dashed'],
      )}
      style={styleOf({ '--mark': colors[at] ?? '' })}
    />
  );
  return (
    <figure ref={figureRef} {...about}>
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
          {marks
            .filter(({ value }) => value >= scale.min && value <= scale.max)
            .map(({ label: name, value, color }) => (
              <span
                key={`${name} ${value}`}
                className={s['mark']}
                style={styleOf({
                  bottom: `${placeOf(scale, value)}%`,
                  ...(color === undefined ? {} : { '--mark': colorOf(color, 0) }),
                })}
              >
                <span className={s['mark-name']}>{name}</span>
              </span>
            ))}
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
      {marks.map(({ label: name, value }) => (
        <div key={`${name} ${value}`} className={s['hidden']}>
          {`${name}: ${write(value)}`}
        </div>
      ))}
      <Numbers
        isOpenable={table}
        {...{ label, xLabel, tableLabel, locale, names, series, values, write }}
      />
      {state}
    </figure>
  );
}
