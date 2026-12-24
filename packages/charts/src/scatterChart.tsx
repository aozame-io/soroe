/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactElement } from '#jsx';
import { useLocale } from '#soroe-ui';

import { cx, styleOf } from './cx';
import { axisWriterOf, colorOf, groupWordOf, knownMarks, writerOf } from './data';
import { MarkLines, MarkTexts } from './marks';
import { Numbers } from './numbers';
import { PointPicker } from './pointPicker';
import { groupsOf, plottedOf, pointAxisOf, rowsOf, type Plotted, type Row } from './points';
import { placeOf } from './scale';
import type { ScatterChartProps, ScatterSeries } from './scatterProps';
import { busyOf, isShown, stateOf } from './state';

// The chart colors, which are no class
import './colors.module.css';
import chart from './chart.module.css';
import s from './scatterChart.module.css';

/** A column of the table. */
type Column = { key: string; label: string; of: (row: Row) => number | string | null };

/** The radius of a point, and of one that stands out, in pixels. */
const RADIUS = { plain: 4, highlighted: 6.5 };

/**
 * How two measures go together: one point for each thing, such as the size of a pull request and the
 * hours until it was merged. For a hundred to a thousand points, where the shape of the cloud and the
 * points far from it are what matters.
 *
 * A point says its name and numbers when the pointer is near it. A click, a tap or the arrow keys
 * choose one. All of them are in the table below, which is also what a page without script has.
 */
export function ScatterChart({
  label,
  data,
  name,
  x,
  y,
  group,
  series: given,
  highlight,
  marks: givenMarks,
  id = 'id',
  selected,
  onSelect,
  height = 240,
  legend,
  table = true,
  nameLabel,
  groupLabel,
  tableLabel,
  className,
  empty,
  ...own
}: ScatterChartProps) {
  const locale = useLocale(own.locale);
  const series: readonly ScatterSeries[] =
    group === undefined
      ? [{ key: '', label: '' }]
      : (given ?? groupsOf(data, group).map((key) => ({ key, label: key })));
  const rows = rowsOf(data, {
    id,
    name,
    group,
    series,
    x: x.key,
    y: y.key,
    isHighlighted: (row) => highlight?.when(row) === true,
  });
  const hasRows = rows.length > 0;
  const state = stateOf(own, !hasRows);
  const about = {
    className: cx(chart['chart'], className),
    'aria-label': label,
    'aria-busy': busyOf(own),
    style: styleOf({ '--plot-height': `${height}px` }),
  };
  if (!hasRows && (state !== null || isShown(empty)))
    return (
      <figure {...about}>
        <div className={chart['none']}>{state ?? empty}</div>
      </figure>
    );

  const marks = knownMarks(givenMarks);
  const across = pointAxisOf(
    rows.map((row) => row.x),
    x,
  );
  const up = pointAxisOf([...rows.map((row) => row.y), ...marks.map(({ value }) => value)], y);
  const points = plottedOf(rows, across, up);
  const [writeX, writeY] = [writerOf(locale, x.format), writerOf(locale, y.format)];
  const [writeAcross, writeUp] = [
    axisWriterOf(locale, x.format, across),
    axisWriterOf(locale, y.format, up),
  ];
  const isRing = (at: number): boolean =>
    (series[at]?.shape ?? (at % 2 === 1 ? 'ring' : 'dot')) === 'ring';
  const colors = series.map(({ color }, at) => colorOf(color, at));
  const key = (at: number): ReactElement => (
    <span
      className={cx(s['key'], isRing(at) && s['is-ring'])}
      style={styleOf({ '--mark': colors[at] ?? '' })}
    />
  );
  const hasSeries = group !== undefined && series.length > 1;
  const columns: Column[] = [
    { key: 'x', label: x.label, of: (row) => row.x },
    { key: 'y', label: y.label, of: (row) => row.y },
  ];
  if (hasSeries)
    columns.push({
      key: 'group',
      label: groupLabel ?? groupWordOf(locale),
      of: (row) => series[row.series]?.label ?? '',
    });
  if (highlight !== undefined)
    columns.push({
      key: 'highlight',
      label: highlight.label,
      of: (row) => (row.isHighlighted ? '✓' : ''),
    });
  const linesOf = (point: Plotted): string[] =>
    [
      point.name,
      `${x.label}: ${writeX(point.x)}`,
      `${y.label}: ${writeY(point.y)}`,
      hasSeries ? series[point.series]?.label : undefined,
      point.isHighlighted ? highlight?.label : undefined,
    ].filter((line) => line !== undefined);
  const layer = (isHighlighted: boolean): ReactElement[] =>
    series.map(({ key: kind }, at) => (
      <g
        key={`${kind} ${String(isHighlighted)}`}
        className={cx(s['points'], isRing(at) && s['is-ring'])}
        style={styleOf({ '--mark': colors[at] ?? '' })}
      >
        {points
          .filter((point) => point.series === at && point.isHighlighted === isHighlighted)
          .map((point) => (
            <circle
              key={point.id}
              cx={`${point.left}%`}
              cy={`${Number((100 - point.bottom).toFixed(3))}%`}
              r={isHighlighted ? RADIUS.highlighted : RADIUS.plain}
            />
          ))}
      </g>
    ));

  return (
    <figure {...about}>
      {(legend ?? (hasSeries || highlight !== undefined)) ? (
        <ul className={chart['legend']}>
          {hasSeries
            ? series.map(({ key: kind, label: text }, at) => (
                <li key={kind} className={chart['entry']}>
                  {key(at)}
                  {text}
                </li>
              ))
            : null}
          {highlight === undefined ? null : (
            <li key="highlight" className={chart['entry']}>
              <span className={cx(s['key'], s['is-highlighted'])} />
              {highlight.label}
            </li>
          )}
        </ul>
      ) : null}
      <div className={cx(chart['body'], s['body'])}>
        <div className={s['up']} aria-hidden="true">
          {y.label}
        </div>
        <div className={s['upward']} aria-hidden="true">
          {up.ticks.map((tick) => (
            <span key={tick} className={s['tick']} style={{ bottom: `${placeOf(up, tick)}%` }}>
              {writeUp(tick)}
            </span>
          ))}
        </div>
        <div className={chart['plot']}>
          <div aria-hidden="true">
            {up.ticks.map((tick) => (
              <span
                key={tick}
                className={chart['rule']}
                style={{ bottom: `${placeOf(up, tick)}%` }}
              />
            ))}
            {across.ticks.map((tick) => (
              <span
                key={tick}
                className={s['rule']}
                style={{ left: `${placeOf(across, tick)}%` }}
              />
            ))}
            <svg className={chart['lines']}>
              {layer(false)}
              {layer(true)}
            </svg>
            <MarkLines scale={up} marks={marks} />
          </div>
          <PointPicker
            {...{ label, points, selected, onSelect, linesOf }}
            markOf={(point) => key(point.series)}
          />
        </div>
        <div className={s['across']} aria-hidden="true">
          {across.ticks.map((tick, at) => (
            <span
              key={tick}
              className={cx(s['number'], at % 2 === 1 && s['is-extra'])}
              style={{ left: `${placeOf(across, tick)}%` }}
            >
              {writeAcross(tick)}
            </span>
          ))}
        </div>
        <div className={s['title']} aria-hidden="true">
          {x.label}
        </div>
      </div>
      <MarkTexts marks={marks} write={writeY} />
      <Numbers
        isOpenable={table}
        xLabel={nameLabel}
        names={rows.map((row) => row.name)}
        series={columns}
        values={rows.map((row) => columns.map(({ of }) => of(row)))}
        write={(value, at) => (at === 0 ? writeX(value) : writeY(value))}
        {...{ label, tableLabel, locale }}
      />
      {state}
    </figure>
  );
}
