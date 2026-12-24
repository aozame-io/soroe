/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { cx, styleOf } from './cx';
import { axisOf, colorOf, fromZero, valuesOf } from './data';
import { Frame, type ChartProps } from './frame';
import { areasOf, linesOf, type Point } from './path';
import { placeOf } from './scale';

import s from './chart.module.css';

export type LineChartProps = ChartProps & {
  /** A light fill from each line down to zero. Best with one series: fills of several hide each other. */
  area?: boolean;
};

/**
 * How numbers change along an order, most often time: one line for each series. A row without a
 * number for a series leaves a gap in its line.
 *
 * The numbers of all series show for the place the pointer is at. They are always in the table below,
 * which is also what screen readers get.
 */
export function LineChart({ area = false, min, max, ...props }: LineChartProps) {
  const { data, series } = props;
  const values = valuesOf(data, series);
  const scale = axisOf(values.map(fromZero), { min, max, marks: props.marks });
  // Each place is the middle of its column, so that the points are above their names
  const pointsOf = (at: number): (Point | null)[] =>
    values.map((row, index) => {
      const value = row[at] ?? null;
      return value === null
        ? null
        : { x: ((index + 0.5) / values.length) * 100, y: 100 - placeOf(scale, value) };
    });
  const zero = 100 - placeOf(scale, 0);
  const isAlone = (row: number, at: number): boolean =>
    (values[row - 1]?.[at] ?? null) === null && (values[row + 1]?.[at] ?? null) === null;
  return (
    <Frame
      {...props}
      scale={scale}
      mark="line"
      under={
        <svg className={s['lines']} viewBox="0 0 100 100" preserveAspectRatio="none">
          {series.map(({ key, color, dashed = false }, at) => {
            const points = pointsOf(at);
            return (
              <g key={key} style={styleOf({ '--mark': colorOf(color, at) })}>
                {area ? <path className={s['area']} d={areasOf(points, zero)} /> : null}
                <path className={cx(s['line'], dashed && s['is-dashed'])} d={linesOf(points)} />
              </g>
            );
          })}
        </svg>
      }
      renderColumn={(row) => (
        <>
          {series.map(({ key, color }, at) => {
            const value = values[row]?.[at] ?? null;
            return value === null ? null : (
              <span
                key={key}
                className={cx(s['dot'], isAlone(row, at) && s['is-alone'])}
                style={styleOf({
                  bottom: `${placeOf(scale, value)}%`,
                  '--mark': colorOf(color, at),
                })}
              />
            );
          })}
        </>
      )}
    />
  );
}
