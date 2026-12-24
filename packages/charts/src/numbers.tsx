/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { cx } from './cx';
import { tableWordOf, type ChartSeries } from './data';

import s from './chart.module.css';

type NumbersProps = {
  label: string;
  xLabel: string | undefined;
  names: readonly string[];
  series: readonly Pick<ChartSeries, 'key' | 'label'>[];
  /** A text is written as it is. */
  values: readonly (readonly (number | string | null)[])[];
  /** Writes a number of the column `at`. */
  write: (value: number, at: number) => string;
};

/** The numbers of the chart, for those who do not see the plot or want to read exact values. */
function DataTable({ label, xLabel, names, series, values, write }: NumbersProps) {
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
                  {typeof value === 'number' ? write(value, at) : (value ?? '')}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * The table of a chart: behind a link that opens it, or, with `isOpenable` off, for screen readers
 * only.
 */
export function Numbers({
  isOpenable,
  tableLabel,
  locale,
  ...props
}: NumbersProps & { isOpenable: boolean; tableLabel: string | undefined; locale: string }) {
  if (!isOpenable)
    return (
      <div className={s['hidden']}>
        <DataTable {...props} />
      </div>
    );
  return (
    <details>
      <summary className={s['summary']}>{tableLabel ?? tableWordOf(locale)}</summary>
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a wide table can be moved with the keyboard too */}
      <div className={s['scroll']} role="region" aria-label={props.label} tabIndex={0}>
        <DataTable {...props} />
      </div>
    </details>
  );
}
