/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { cx } from './cx';
import type { ChartSeries } from './data';

import s from './chart.module.css';

/** The numbers of the chart, for those who do not see the plot or want to read exact values. */
export function DataTable({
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
