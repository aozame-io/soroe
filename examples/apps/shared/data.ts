// Fixture data used by every framework's stories (an online shop's admin screens).
export type OrderStatus = 'paid' | 'pending' | 'refunded';
export type Order = {
  id: string;
  customer: string;
  date: string;
  status: OrderStatus;
  total: number;
};
export type Product = {
  id: string;
  name: string;
  price: number;
  salePrice?: number;
  stock: number;
  rating: number;
};
export type User = { id: number; name: string; email: string; role: 'admin' | 'staff' | 'viewer' };

const NAMES = [
  'Aiko Tanaka',
  'Ben Carter',
  'Chloé Martin',
  'Daniel Kim',
  'Eva Novak',
  'Farid Haddad',
  'Grace Liu',
];
const STATUSES: OrderStatus[] = ['paid', 'paid', 'pending', 'paid', 'refunded'];

export const orders: Order[] = Array.from({ length: 23 }, (_, i) => ({
  id: `#${String(1001 + i)}`,
  customer: NAMES[(i * 3) % NAMES.length] ?? '',
  date: `2026-12-${String(1 + (i % 20)).padStart(2, '0')}`,
  status: STATUSES[i % STATUSES.length] ?? 'paid',
  total: ((i * 7919) % 480) + 20 + (i % 4) * 0.25,
}));

export const shirt: Product = { id: 'p1', name: 'Linen Shirt', price: 59, stock: 12, rating: 4.5 };
export const onSale: Product = {
  id: 'p2',
  name: 'Canvas Tote',
  price: 24,
  salePrice: 18,
  stock: 40,
  rating: 4.8,
};
export const soldOut: Product = { id: 'p3', name: 'Wool Beanie', price: 32, stock: 0, rating: 4.1 };
export const lowStock: Product = {
  id: 'p4',
  name: 'Leather Belt',
  price: 75,
  stock: 3,
  rating: 3.9,
};
export const products = [shirt, onSale, soldOut, lowStock];

export const users: User[] = [
  { id: 1, name: 'Aiko Tanaka', email: 'aiko@example.com', role: 'admin' },
  { id: 2, name: 'Ben Carter', email: 'ben@example.com', role: 'staff' },
  { id: 3, name: 'Chloé Martin', email: 'chloe@example.com', role: 'staff' },
  { id: 4, name: 'Daniel Kim', email: 'daniel@example.com', role: 'viewer' },
  { id: 5, name: 'Eva Novak', email: 'eva@example.com', role: 'viewer' },
];

export const tabs = [
  { id: 'overview', label: 'Overview', content: 'Sales are up 12% this week.' },
  { id: 'inventory', label: 'Inventory', content: '3 products are low on stock.' },
  { id: 'settings', label: 'Settings', content: 'Store is open for orders.' },
];

export const money = (n: number, currency = 'USD', locale = 'en-US') =>
  new Intl.NumberFormat(locale, { style: 'currency', currency }).format(n);

export type SortKey = 'customer' | 'date' | 'total';
export function sortOrders(rows: Order[], key: SortKey, dir: 'asc' | 'desc'): Order[] {
  const sign = dir === 'asc' ? 1 : -1;
  return rows.toSorted((a, b) => (a[key] < b[key] ? -sign : a[key] > b[key] ? sign : 0));
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;
export function validateLogin(
  email: string,
  password: string,
): { email?: string; password?: string } {
  const errors: { email?: string; password?: string } = {};
  if (!EMAIL.test(email)) errors.email = 'Enter a valid email address';
  if (password.length < 8) errors.password = 'Password must be at least 8 characters';
  return errors;
}

export const initials = (name: string) =>
  name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2);

export function stats(rows: Order[]) {
  const paid = rows.filter((o) => o.status === 'paid');
  return {
    revenue: money(paid.reduce((s, o) => s + o.total, 0)),
    orders: String(rows.length),
    customers: String(new Set(rows.map((o) => o.customer)).size),
  };
}

export type UsersState =
  | { kind: 'loading' }
  | { kind: 'error'; status: number }
  | { kind: 'ok'; users: User[] };

const isUsers = (v: unknown): v is User[] =>
  Array.isArray(v) && v.every((u) => typeof u === 'object' && u !== null && 'email' in u);

/** Fetches the user list for UserList. Never rejects: a network failure is status 0. */
export async function loadUsers(
  endpoint: string,
): Promise<Exclude<UsersState, { kind: 'loading' }>> {
  try {
    const r = await fetch(endpoint);
    if (!r.ok) return { kind: 'error', status: r.status };
    const body: unknown = await r.json();
    return isUsers(body) ? { kind: 'ok', users: body } : { kind: 'error', status: r.status };
  } catch {
    return { kind: 'error', status: 0 };
  }
}

/** A text field's value from FormData (`get` can also return a File). */
export const formText = (data: FormData, name: string) => {
  const v = data.get(name);
  return typeof v === 'string' ? v : '';
};
