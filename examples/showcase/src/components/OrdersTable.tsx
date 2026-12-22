import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { Order } from '../lib/orders';
import { money } from '../lib/shop';
import { Button } from './Button';
import { StatusBadge } from './StatusBadge';

export type OrdersTableProps = {
  orders: Order[];
  /** Orders on one page */
  pageSize?: number;
};

/** Orders, newest first, a page at a time. */
export function OrdersTable({ orders, pageSize = 5 }: OrdersTableProps) {
  const { t, i18n } = useTranslation();
  const [page, setPage] = useState(0);
  if (orders.length === 0) return <p className="empty">{t('noOrders')}</p>;
  const day = new Intl.DateTimeFormat(i18n.language, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
  const start = page * pageSize;
  const end = Math.min(start + pageSize, orders.length);
  return (
    <div className="orders">
      <table>
        <thead>
          <tr>
            <th>{t('order')}</th>
            <th>{t('customer')}</th>
            <th>{t('date')}</th>
            <th className="number">{t('total')}</th>
            <th>{t('status')}</th>
          </tr>
        </thead>
        <tbody>
          {orders.slice(start, end).map(({ id, customer, date, total, status }) => (
            <tr key={id}>
              <td>{id}</td>
              <td>{customer}</td>
              <td>{day.format(new Date(date))}</td>
              <td className="number">{money(total, i18n.language)}</td>
              <td>
                <StatusBadge status={status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="orders__pages">
        <span role="status">{t('range', { start: start + 1, end, total: orders.length })}</span>
        <Button
          label={t('previous')}
          size="small"
          disabled={page === 0}
          onClick={() => {
            setPage(page - 1);
          }}
        />
        <Button
          label={t('next')}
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
