/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useLocale } from '#soroe-ui';

import { cx, styleOf } from './cx';
import { colorOf, partOf, writerOf, type ChartFormat, type ChartItem } from './data';
import { busyOf, isShown, stateOf, type StateProps } from './state';

// The chart colors, which are no class
import './colors.module.css';
import s from './donut.module.css';

export type DonutChartProps = StateProps & {
  /** What the chart shows, in a few words: its name for screen readers. */
  label: string;
  /** The parts, best from the largest to the smallest. Up to about six; put the rest together. */
  items: readonly ChartItem[];
  /** How numbers are written: options of `Intl.NumberFormat`, or a function. */
  format?: ChartFormat;
  /** In the middle of the ring. Left out, the sum of the parts. */
  total?: string;
  /** Small, under the number in the middle: what it counts, such as `Orders`. */
  totalLabel?: string;
  /** A locale for the numbers, such as `de-DE`. Left out, that of `UiProvider`, then of the page. */
  locale?: string;
  /** For its place on the page, such as the width. */
  className?: string | undefined;
};

/** The space between two parts, in percent of the ring. */
const GAP = 0.8;
/** So that a very small part is still seen. */
const LEAST = 0.4;

const short = (value: number): number => Number(value.toFixed(3));

/**
 * The parts of a whole as a ring, with the number and the share of each part beside it. For a few
 * parts whose sum means something. To compare many, take `BarList`: lengths are easier to compare
 * than angles.
 */
export function DonutChart({
  label,
  items,
  format,
  total,
  totalLabel,
  className,
  empty,
  ...own
}: DonutChartProps) {
  const locale = useLocale(own.locale);
  const isNone = items.length === 0;
  const state = stateOf(own, isNone);
  const about = {
    className: cx(s['donut'], className),
    'aria-label': label,
    'aria-busy': busyOf(own),
  };
  if (isNone && (state !== null || isShown(empty)))
    return (
      <figure {...about}>
        <div className={s['none']}>{state ?? empty}</div>
      </figure>
    );

  const write = writerOf(locale, format);
  const writeShare = writerOf(locale, { style: 'percent', maximumFractionDigits: 1 });
  const parts = items.map(({ value }) => partOf(value));
  const sum = parts.reduce((all, part) => all + part, 0);
  const shares = parts.map((part) => (sum === 0 ? 0 : part / sum));
  const isOne = shares.filter((share) => share > 0).length === 1;
  const startOf = (at: number): number =>
    shares.slice(0, at).reduce((all, share) => all + share, 0) * 100;
  return (
    <figure {...about}>
      <div className={s['ring']} aria-hidden="true">
        <svg className={s['drawing']} viewBox="0 0 100 100">
          <circle className={s['track']} cx="50" cy="50" r="42" />
          {shares.map((share, at) =>
            share === 0 ? null : (
              <circle
                // oxlint-disable-next-line react/no-array-index-key -- two parts may have the same name
                key={at}
                className={s['part']}
                cx="50"
                cy="50"
                r="42"
                pathLength="100"
                style={styleOf({
                  strokeDasharray: `${short(Math.max(LEAST, share * 100 - (isOne ? 0 : GAP)))} 100`,
                  strokeDashoffset: String(short(-startOf(at))),
                  '--mark': colorOf(items[at]?.color, at),
                })}
              />
            ),
          )}
        </svg>
        <div className={s['middle']}>
          <span className={s['total']}>{total ?? write(sum)}</span>
          {totalLabel === undefined ? null : <span>{totalLabel}</span>}
        </div>
      </div>
      <ul className={s['parts']}>
        {items.map(({ label: name, value, color }, at) => (
          // oxlint-disable-next-line react/no-array-index-key -- two parts may have the same name
          <li key={at} className={s['entry']}>
            <span className={s['key']} style={styleOf({ '--mark': colorOf(color, at) })} />
            <span className={s['name']}>{name}</span>{' '}
            <span className={s['value']}>{write(value)}</span>{' '}
            <span className={s['share']}>{writeShare(shares[at] ?? 0)}</span>
          </li>
        ))}
      </ul>
      {state === null ? null : <div className={s['state']}>{state}</div>}
    </figure>
  );
}
