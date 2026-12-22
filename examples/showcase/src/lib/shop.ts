/** The coffee shop's data, used by the components and the stories. */
export type Roast = 'light' | 'medium' | 'dark';
export type Coffee = {
  id: 'sunrise' | 'harbor' | 'midnight' | 'meadow';
  roast: Roast;
  price: number;
  stock: number;
  /** Color of the bag */
  color: string;
};

export const coffees: Coffee[] = [
  { id: 'sunrise', roast: 'light', price: 14, stock: 24, color: '#e8a33d' },
  { id: 'harbor', roast: 'medium', price: 16, stock: 9, color: '#3b7ea1' },
  { id: 'midnight', roast: 'dark', price: 18, stock: 31, color: '#4b3b6b' },
  { id: 'meadow', roast: 'light', price: 15, stock: 0, color: '#6a9a5b' },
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
