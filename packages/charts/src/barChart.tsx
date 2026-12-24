/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { cx, styleOf } from './cx';
import { axisOf, colorOf, fromZero, stackOf, valuesOf, type Part } from './data';
import { Frame, type ChartProps } from './frame';
import { placeOf, type Scale } from './scale';

import s from './chart.module.css';

export type BarChartProps = ChartProps & {
  /** The series of a row on top of each other, as parts of one bar, instead of side by side. */
  stacked?: boolean;
};

/** The space between the parts of a stack: the surface shows through, whatever its color. */
const GAP = 2;

/** Where a part is drawn, from the bottom of the plot. A part that stands on another leaves the gap. */
function boxOf(scale: Scale, part: Part, isOnAnother: boolean) {
  const [from, to] = [placeOf(scale, part.from), placeOf(scale, part.to)];
  const [bottom, size] = [Math.min(from, to), Number(Math.abs(to - from).toFixed(3))];
  if (!isOnAnother) return { bottom: `${bottom}%`, height: `${size}%` };
  const isUp = to >= from;
  return {
    bottom: isUp ? `calc(${bottom}% + ${GAP}px)` : `${bottom}%`,
    // A part thinner than the gap has a height below zero, which CSS draws as none
    height: `calc(${size}% - ${GAP}px)`,
  };
}

/**
 * Amounts side by side, one group of bars for each row of `data`: sales by month, people by team.
 * With `stacked`, the series of a row are parts of one bar, and its height is their sum.
 *
 * The numbers show when the pointer is on a group. They are always in the table below, which is also
 * what screen readers get.
 */
export function BarChart({ stacked = false, min, max, ...props }: BarChartProps) {
  const { data, series } = props;
  const rows = valuesOf(data, series).map((values) =>
    stacked ? stackOf(values) : fromZero(values),
  );
  const scale = axisOf(rows, { min, max, marks: props.marks });
  // The part of a stack that is farthest from zero has the round end
  const isEnd = (parts: readonly (Part | null)[], at: number): boolean => {
    const part = parts[at];
    if (part === null || part === undefined || part.to === part.from) return false;
    if (!stacked) return true;
    const isUp = part.to > part.from;
    return !parts.some(
      (other, index) =>
        index !== at &&
        other !== null &&
        other.to !== other.from &&
        (isUp ? other.to > part.to : other.to < part.to),
    );
  };
  const bar = (parts: readonly (Part | null)[], at: number) => {
    const part = parts[at];
    if (part === null || part === undefined || part.to === part.from) return null;
    const isUp = part.to > part.from;
    return (
      <span
        key={series[at]?.key}
        className={cx(s['bar'], isEnd(parts, at) && (isUp ? s['is-up'] : s['is-down']))}
        style={styleOf({
          ...boxOf(scale, part, stacked && part.from !== 0),
          '--mark': colorOf(series[at]?.color, at),
        })}
      />
    );
  };
  return (
    <Frame
      {...props}
      scale={scale}
      mark="bar"
      renderColumn={(row) => {
        const parts = rows[row] ?? [];
        return (
          <div className={s['bars']}>
            {stacked ? (
              <span className={s['slot']}>{parts.map((_, at) => bar(parts, at))}</span>
            ) : (
              parts.map((_, at) => (
                <span key={series[at]?.key} className={s['slot']}>
                  {bar(parts, at)}
                </span>
              ))
            )}
          </div>
        );
      }}
    />
  );
}
