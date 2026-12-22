import { useState } from 'react';

import type { Order } from '../lib/orders';
import { money } from '../lib/shop';
import { Button } from './Button';
import { StatusBadge } from './StatusBadge';

export type OrdersTableProps = {
  orders: Order[];
  /** Orders on one page */
  pageSize?: number;
};

const day = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' });

/** Orders, newest first, a page at a time. */
export function OrdersTable({ orders, pageSize = 5 }: OrdersTableProps) {
  const [page, setPage] = useState(0);
  if (orders.length === 0) return <p className="empty">No orders yet</p>;
  const start = page * pageSize;
  const end = Math.min(start + pageSize, orders.length);
  return (
    <div className="orders">
      <table>
        <thead>
          <tr>
            <th>Order</th>
            <th>Customer</th>
            <th>Date</th>
            <th className="number">Total</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {orders.slice(start, end).map(({ id, customer, date, total, status }) => (
            <tr key={id}>
              <td>{id}</td>
              <td>{customer}</td>
              <td>{day.format(new Date(date))}</td>
              <td className="number">{money(total)}</td>
              <td>
                <StatusBadge status={status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="orders__pages">
        <span role="status">{`${String(start + 1)}–${String(end)} of ${String(orders.length)}`}</span>
        <Button
          label="Previous"
          size="small"
          disabled={page === 0}
          onClick={() => {
            setPage(page - 1);
          }}
        />
        <Button
          label="Next"
          size="small"
          disabled={end === orders.length}
          onClick={() => {
            setPage(page + 1);
          }}
        />
      </div>
    </div>
  );
}
