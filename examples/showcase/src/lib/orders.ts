/** Orders of the last 60 days, the same on every run. */
import { coffees, type Coffee } from './shop';

export type OrderStatus = 'paid' | 'pending' | 'refunded';
export type Order = {
  id: string;
  customer: string;
  coffee: Coffee['id'];
  /** ISO date */
  date: string;
  total: number;
  status: OrderStatus;
};

export const team = [
  { name: 'Aiko Tanaka', role: 'Head roaster' },
  { name: 'Ben Carter', role: 'Store manager' },
  { name: 'Chloé Martin', role: 'Buyer' },
  { name: 'Daniel Kim', role: 'Support' },
  { name: 'Eva Novak', role: 'Shipping' },
];

const CUSTOMERS = ['Farid Haddad', 'Grace Liu', 'Hugo Alves', 'Ines Weber', 'Jonas Berg'];
const STATUSES: OrderStatus[] = ['pending', 'paid', 'paid', 'refunded', 'paid', 'paid', 'paid'];
const TODAY = Date.UTC(2026, 11, 20);
const DAY = 86_400_000;

/** ISO date */
const daysAgo = (days: number): string => new Date(TODAY - days * DAY).toISOString().slice(0, 10);

/** Newest first, two a day */
export const orders: Order[] = Array.from({ length: 112 }, (_, i) => {
  const { id: coffee, price } = coffees[(i * 5) % coffees.length] ?? { id: 'sunrise', price: 14 };
  return {
    id: `#${String(1420 - i)}`,
    customer: CUSTOMERS[(i * 3) % CUSTOMERS.length] ?? '',
    coffee,
    date: daysAgo(Math.floor(i / 2)),
    total: price * (1 + ((i * 7) % 5)) + (i < 60 ? 6 : 4),
    status: STATUSES[i % STATUSES.length] ?? 'paid',
  };
});

function summary(rows: Order[]) {
  const paid = rows.filter((order) => order.status === 'paid');
  const revenue = paid.reduce((sum, order) => sum + order.total, 0);
  return { revenue, orders: rows.length, average: revenue / Math.max(paid.length, 1) };
}

/** Change from `before` to `now`, in whole percent */
const change = (now: number, before: number): number =>
  before === 0 ? 0 : Math.round((now / before - 1) * 100);

/** Orders and figures of the last `days` days, and how they compare with the days before. */
export function period(all: Order[], days: number) {
  const rows = all.filter((order) => order.date > daysAgo(days));
  const now = summary(rows);
  const before = summary(
    all.filter((order) => order.date > daysAgo(days * 2) && order.date <= daysAgo(days)),
  );
  return {
    rows,
    revenue: { value: now.revenue, change: change(now.revenue, before.revenue) },
    orders: { value: now.orders, change: change(now.orders, before.orders) },
    average: { value: now.average, change: change(now.average, before.average) },
  };
}
