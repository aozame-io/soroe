import { useState } from 'preact/hooks';

import { money, sortOrders, type Order, type SortKey } from '../../../shared/data';
import { Button } from './Button';
import { StatusBadge } from './StatusBadge';

export type OrdersTableProps = { rows: Order[]; pageSize?: number };

const COLUMNS: { key: SortKey; label: string; num: boolean }[] = [
  { key: 'customer', label: 'Customer', num: false },
  { key: 'date', label: 'Date', num: false },
  { key: 'total', label: 'Total', num: true },
];

export function OrdersTable({ rows, pageSize = 5 }: OrdersTableProps) {
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' } | null>(null);
  const [page, setPage] = useState(0);
  if (rows.length === 0) return <p className="table__empty">No orders yet</p>;
  const sorted = sort ? sortOrders(rows, sort.key, sort.dir) : rows;
  const pages = Math.ceil(sorted.length / pageSize);
  const visible = sorted.slice(page * pageSize, page * pageSize + pageSize);
  const toggle = (key: SortKey) => {
    setSort((s) =>
      s?.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' },
    );
    setPage(0);
  };
  return (
    <div>
      <table className="table">
        <thead>
          <tr>
            <th>Order</th>
            {COLUMNS.map((c) => (
              <th
                key={c.key}
                className={c.num ? 'num' : undefined}
                aria-sort={
                  sort?.key === c.key
                    ? sort.dir === 'asc'
                      ? 'ascending'
                      : 'descending'
                    : undefined
                }
              >
                <button type="button" onClick={() => toggle(c.key)}>
                  {c.label}
                  {sort?.key === c.key ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : ''}
                </button>
              </th>
            ))}
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {visible.map((o) => (
            <tr key={o.id}>
              <td>{o.id}</td>
              <td>{o.customer}</td>
              <td>{o.date}</td>
              <td className="num">{money(o.total)}</td>
              <td>
                <StatusBadge status={o.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="table__footer">
        <span role="status">{`${page * pageSize + 1}–${Math.min((page + 1) * pageSize, sorted.length)} of ${sorted.length}`}</span>
        <Button
          label="Previous"
          size="sm"
          disabled={page === 0}
          onClick={() => setPage(page - 1)}
        />
        <Button
          label="Next"
          size="sm"
          disabled={page >= pages - 1}
          onClick={() => setPage(page + 1)}
        />
      </div>
    </div>
  );
}
