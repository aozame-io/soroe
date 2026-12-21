import { stats, type Order } from '../../../shared/data';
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
] as const;

export function Dashboard({ storeName, orders, current = 'dashboard' }: DashboardProps) {
  const s = stats(orders);
  return (
    <div className="shell">
      <header className="shell__header">
        <span className="shell__brand">{storeName}</span>
        <nav className="shell__nav" aria-label="Main">
          {NAV.map((n) => (
            <a key={n.id} href={`#${n.id}`} aria-current={n.id === current ? 'page' : undefined}>
              {n.label}
            </a>
          ))}
        </nav>
      </header>
      <main className="shell__main">
        <section className="stats" aria-label="Summary">
          <div className="stat">
            <div className="stat__label">Revenue</div>
            <div className="stat__value">{s.revenue}</div>
          </div>
          <div className="stat">
            <div className="stat__label">Orders</div>
            <div className="stat__value">{s.orders}</div>
          </div>
          <div className="stat">
            <div className="stat__label">Customers</div>
            <div className="stat__value">{s.customers}</div>
          </div>
        </section>
        <div className="columns">
          <section aria-label="Recent orders">
            <h2>Recent orders</h2>
            <OrdersTable rows={orders} />
          </section>
          <section aria-label="Team">
            <h2>Team</h2>
            <UserList />
          </section>
        </div>
      </main>
    </div>
  );
}
