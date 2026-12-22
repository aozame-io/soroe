import { OrdersTable } from '../components/OrdersTable';
import { SalesChart } from '../components/SalesChart';
import { StatCard } from '../components/StatCard';
import { StockList } from '../components/StockList';
import { period, team, type Order } from '../lib/orders';
import { money } from '../lib/shop';

export type DashboardProps = {
  storeName: string;
  /** Days to look back */
  days: 7 | 30;
  /** Lists who works here, next to the orders */
  showTeam: boolean;
  orders: Order[];
  /** Sales of each week, oldest first */
  sales: number[];
};

const NAV = ['Dashboard', 'Orders', 'Coffees'];

/** What the shop's staff see first: the figures, the latest orders, sales and stock. */
export function Dashboard({ storeName, days, showTeam, orders, sales }: DashboardProps) {
  const { rows, revenue, orders: count, average } = period(orders, days);
  return (
    <div className="admin">
      <header className="admin__bar">
        <strong>{storeName}</strong>
        <nav aria-label="Main">
          {NAV.map((name, i) => (
            <a key={name} href="#root" aria-current={i === 0 ? 'page' : undefined}>
              {name}
            </a>
          ))}
        </nav>
      </header>
      <main className="admin__main">
        <section className="admin__stats" aria-label={`Last ${String(days)} days`}>
          <StatCard label="Revenue" value={money(revenue.value)} change={revenue.change} />
          <StatCard label="Orders" value={String(count.value)} change={count.change} />
          <StatCard label="Average order" value={money(average.value)} change={average.change} />
        </section>
        <div className={showTeam ? 'admin__columns' : undefined}>
          <section aria-label="Recent orders">
            <h2>Recent orders</h2>
            <OrdersTable key={days} orders={rows} />
          </section>
          {showTeam ? (
            <section aria-label="Team">
              <h2>Team</h2>
              <ul className="team">
                {team.map(({ name, role }) => (
                  <li key={name}>
                    <span className="team__initials" aria-hidden="true">
                      {name.replaceAll(/(?<=\p{L})\p{L}+|\s/gu, '')}
                    </span>
                    <span>
                      <strong>{name}</strong>
                      <small>{role}</small>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
        <div className="admin__columns">
          <section aria-label="Sales">
            <h2>Sales</h2>
            <SalesChart sales={sales} />
          </section>
          <section aria-label="Stock">
            <h2>Stock</h2>
            <StockList />
          </section>
        </div>
      </main>
    </div>
  );
}
