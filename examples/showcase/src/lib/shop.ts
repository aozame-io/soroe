/** The coffee shop's data, used by the components and the stories. */
export const ROASTS = ['light', 'medium', 'dark'] as const;
export type Roast = (typeof ROASTS)[number];
export type Coffee = {
  id: 'sunrise' | 'harbor' | 'midnight' | 'meadow';
  roast: Roast;
  price: number;
  stock: number;
  /** Color behind the bag */
  color: string;
};

export const coffees: Coffee[] = [
  { id: 'sunrise', roast: 'light', price: 14, stock: 24, color: '#ffb938' },
  { id: 'harbor', roast: 'medium', price: 16, stock: 9, color: '#58b4e5' },
  { id: 'midnight', roast: 'dark', price: 18, stock: 31, color: '#8f73ea' },
  { id: 'meadow', roast: 'light', price: 15, stock: 0, color: '#f59bb4' },
];

export const money = (amount: number, locale = 'en'): string =>
  new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD' }).format(amount);

export type StockItem = { id: string; name: string; left: number };

export const stock: StockItem[] = [
  { id: 'sunrise', name: 'Sunrise blend', left: 24 },
  { id: 'harbor', name: 'Harbor house', left: 9 },
  { id: 'midnight', name: 'Midnight espresso', left: 31 },
  { id: 'meadow', name: 'Meadow decaf', left: 0 },
];
