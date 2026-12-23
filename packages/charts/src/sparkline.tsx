/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { cx, styleOf } from './cx';
import { colorOf, type ChartColor } from './data';
import { areasOf, linesOf, type Point } from './path';

// The chart colors, which are no class
import './colors.module.css';
import s from './sparkline.module.css';

export type SparklineProps = {
  /**
   * What the line says, in words, for screen readers: `Orders, last 12 weeks: up from 120 to 176`.
   * Nothing else of it is read.
   */
  label: string;
  /** The numbers in order, the newest last. `null` leaves a gap. */
  values: readonly (number | null)[];
  /** One of the eight chart colors by its number, or any CSS color. Left out, the first. */
  color?: ChartColor;
  /** A light fill under the line. */
  area?: boolean;
  /** For its place on the page, such as the width. */
  className?: string | undefined;
};

/**
 * The shape of a row of numbers, without axes or names: for a tile of numbers or a table cell,
 * beside the number of now. It goes from the smallest value to the largest, so it shows the
 * direction, not the size. For values to read off, use `LineChart`.
 */
export function Sparkline({ label, values, color, area = false, className }: SparklineProps) {
  const known = values.filter((value) => value !== null);
  const [low, high] = [Math.min(...known), Math.max(...known)];
  // Numbers that are all the same are a line through the middle
  const y = (value: number): number =>
    high > low ? 100 - ((value - low) / (high - low)) * 100 : 50;
  const points = values.map((value, index): Point | null =>
    value === null
      ? null
      : { x: values.length > 1 ? (index / (values.length - 1)) * 100 : 50, y: y(value) },
  );
  const end = points.findLast((point) => point !== null);
  return (
    <span
      className={cx(s['sparkline'], className)}
      role="img"
      aria-label={label}
      style={styleOf({ '--mark': colorOf(color, 0) })}
    >
      <span className={s['sparkline-plot']}>
        <svg
          className={s['sparkline-lines']}
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {area ? <path className={s['sparkline-area']} d={areasOf(points, 100)} /> : null}
          <path className={s['sparkline-line']} d={linesOf(points)} />
        </svg>
        {end !== undefined && (
          <span
            className={s['sparkline-end']}
            style={{ left: `${end.x}%`, bottom: `${100 - end.y}%` }}
          />
        )}
      </span>
    </span>
  );
}
