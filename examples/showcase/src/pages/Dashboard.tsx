import { useTranslation } from 'react-i18next';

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

const NAV = ['dashboard', 'orders', 'coffees'];

/** What the shop's staff see first: the figures, the latest orders, sales and stock. */
export function Dashboard({ storeName, days, showTeam, orders, sales }: DashboardProps) {
  const { t, i18n } = useTranslation();
  const { rows, revenue, orders: count, average } = period(orders, days);
  return (
    <div className="admin">
      <header className="admin__bar">
        <strong>{storeName}</strong>
        <nav aria-label={t('mainMenu')}>
          {NAV.map((name, i) => (
            <a key={name} href="#root" aria-current={i === 0 ? 'page' : undefined}>
              {t(name)}
            </a>
          ))}
        </nav>
      </header>
      <main className="admin__main">
        <section className="admin__stats" aria-label={t('lastDays', { days })}>
          <StatCard
            label={t('revenue')}
            value={money(revenue.value, i18n.language)}
            change={revenue.change}
          />
          <StatCard label={t('orders')} value={String(count.value)} change={count.change} />
          <StatCard
            label={t('averageOrder')}
            value={money(average.value, i18n.language)}
            change={average.change}
          />
        </section>
        <div className={showTeam ? 'admin__columns' : undefined}>
          <section aria-label={t('recentOrders')}>
            <h2>{t('recentOrders')}</h2>
            <OrdersTable key={days} orders={rows} />
          </section>
          {showTeam ? (
            <section aria-label={t('team')}>
              <h2>{t('team')}</h2>
              <ul className="team">
                {team.map(({ name, role }) => (
                  <li key={name}>
                    <span className="team__initials" aria-hidden="true">
                      {name.replaceAll(/(?<=\p{L})\p{L}+|\s/gu, '')}
                    </span>
                    <span>
                      <strong>{name}</strong>
                      <small>{t(role)}</small>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
        <div className="admin__columns">
          <section aria-label={t('sales')}>
            <h2>{t('sales')}</h2>
            <SalesChart sales={sales} />
          </section>
          <section aria-label={t('stock')}>
            <h2>{t('stock')}</h2>
            <StockList />
          </section>
        </div>
      </main>
    </div>
  );
}
