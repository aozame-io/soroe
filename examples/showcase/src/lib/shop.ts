/** The coffee shop's data, used by the components and the stories. */
export const ROASTS = ['light', 'medium', 'dark'] as const;
export type Roast = (typeof ROASTS)[number];
export type Coffee = {
  id: 'sunrise' | 'harbor' | 'midnight' | 'meadow';
  roast: Roast;
  price: number;
  stock: number;
  /** Color of the bag */
  color: string;
};

export const coffees: Coffee[] = [
  { id: 'sunrise', roast: 'light', price: 14, stock: 24, color: '#d3d8e1' },
  { id: 'harbor', roast: 'medium', price: 16, stock: 9, color: '#9aa3b4' },
  { id: 'midnight', roast: 'dark', price: 18, stock: 31, color: '#3f4657' },
  { id: 'meadow', roast: 'light', price: 15, stock: 0, color: '#e2e5eb' },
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

/** Bags sold each week, oldest first */
export const weeklySales = [
  42, 51, 48, 60, 57, 66, 71, 64, 78, 82, 75, 88, 93, 86, 97, 104, 99, 112, 108, 121, 117, 126, 134,
  129,
];
