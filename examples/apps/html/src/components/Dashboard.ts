import { stats, type Order } from '../../../shared/data';
import { h } from '../dom';
import { OrdersTable } from './OrdersTable';
import { UserList } from './UserList';

export type DashboardProps = {
  storeName: string;
  orders: Order[];
  current?: 'dashboard' | 'orders' | 'products';
};

const NAV = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'orders', label: 'Orders' },
  { id: 'products', label: 'Products' },
];

const stat = (label: string, value: string) =>
  h(
    'div',
    { className: 'stat' },
    h('div', { className: 'stat__label' }, label),
    h('div', { className: 'stat__value' }, value),
  );

export function Dashboard({ storeName, orders, current = 'dashboard' }: DashboardProps) {
  const s = stats(orders);
  return h(
    'div',
    { className: 'shell' },
    h(
      'header',
      { className: 'shell__header' },
      h('span', { className: 'shell__brand' }, storeName),
      h(
        'nav',
        { className: 'shell__nav', 'aria-label': 'Main' },
        NAV.map((n) =>
          h(
            'a',
            { href: `#${n.id}`, 'aria-current': n.id === current ? 'page' : undefined },
            n.label,
          ),
        ),
      ),
    ),
    h(
      'main',
      { className: 'shell__main' },
      h(
        'section',
        { className: 'stats', 'aria-label': 'Summary' },
        stat('Revenue', s.revenue),
        stat('Orders', s.orders),
        stat('Customers', s.customers),
      ),
      h(
        'div',
        { className: 'columns' },
        h(
          'section',
          { 'aria-label': 'Recent orders' },
          h('h2', {}, 'Recent orders'),
          OrdersTable({ rows: orders }),
        ),
        h('section', { 'aria-label': 'Team' }, h('h2', {}, 'Team'), UserList({})),
      ),
    ),
  );
}
