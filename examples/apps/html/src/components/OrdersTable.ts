import { money, sortOrders, type Order, type SortKey } from '../../../shared/data';
import { h } from '../dom';
import { Button } from './Button';
import { StatusBadge } from './StatusBadge';

export type OrdersTableProps = { rows: Order[]; pageSize?: number };

const COLUMNS: { key: SortKey; label: string; num: boolean }[] = [
  { key: 'customer', label: 'Customer', num: false },
  { key: 'date', label: 'Date', num: false },
  { key: 'total', label: 'Total', num: true },
];

export function OrdersTable({ rows, pageSize = 5 }: OrdersTableProps) {
  if (rows.length === 0) return h('p', { className: 'table__empty' }, 'No orders yet');
  const root = h('div', {});
  let sort: { key: SortKey; dir: 'asc' | 'desc' } | null = null;
  let page = 0;
  const draw = () => {
    const sorted = sort ? sortOrders(rows, sort.key, sort.dir) : rows;
    const pages = Math.ceil(sorted.length / pageSize);
    const visible = sorted.slice(page * pageSize, page * pageSize + pageSize);
    const s = sort;
    root.replaceChildren(
      h(
        'table',
        { className: 'table' },
        h(
          'thead',
          {},
          h(
            'tr',
            {},
            h('th', {}, 'Order'),
            COLUMNS.map((c) =>
              h(
                'th',
                {
                  className: c.num ? 'num' : undefined,
                  'aria-sort':
                    s?.key === c.key ? (s.dir === 'asc' ? 'ascending' : 'descending') : undefined,
                },
                h(
                  'button',
                  {
                    type: 'button',
                    onclick: () => {
                      sort =
                        s?.key === c.key
                          ? { key: c.key, dir: s.dir === 'asc' ? 'desc' : 'asc' }
                          : { key: c.key, dir: 'asc' };
                      page = 0;
                      draw();
                    },
                  },
                  c.label + (s?.key === c.key ? (s.dir === 'asc' ? ' ▲' : ' ▼') : ''),
                ),
              ),
            ),
            h('th', {}, 'Status'),
          ),
        ),
        h(
          'tbody',
          {},
          visible.map((o) =>
            h(
              'tr',
              {},
              h('td', {}, o.id),
              h('td', {}, o.customer),
              h('td', {}, o.date),
              h('td', { className: 'num' }, money(o.total)),
              h('td', {}, StatusBadge({ status: o.status })),
            ),
          ),
        ),
      ),
      h(
        'div',
        { className: 'table__footer' },
        h(
          'span',
          { role: 'status' },
          `${page * pageSize + 1}–${Math.min((page + 1) * pageSize, sorted.length)} of ${sorted.length}`,
        ),
        Button({
          label: 'Previous',
          size: 'sm',
          disabled: page === 0,
          onClick: () => {
            page -= 1;
            draw();
          },
        }),
        Button({
          label: 'Next',
          size: 'sm',
          disabled: page >= pages - 1,
          onClick: () => {
            page += 1;
            draw();
          },
        }),
      ),
    );
  };
  draw();
  return root;
}
