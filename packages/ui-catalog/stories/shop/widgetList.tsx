/** @jsxImportSource #jsx */
/** Every widget there is, by its id. What is saved for a person is only ids and sizes. */
import type { DashboardItem } from '@soroe/ui/preact';

import type { ReactNode } from '#jsx';

import type { Period } from './shopNumbers';
import { Figure, Hours, Latest, Products, Sales, Sources } from './shopWidgets';

type Widget = Omit<DashboardItem, 'id'> & { draw: (period: Period) => ReactNode };

const MONEY = { style: 'currency', currency: 'USD', maximumFractionDigits: 0 } as const;

export const WIDGETS: Readonly<Record<string, Widget>> = {
  revenue: {
    title: 'Revenue',
    titleHidden: true,
    draw: (period) => <Figure period={period} measure="sales" title="Revenue" format={MONEY} />,
  },
  orders: {
    title: 'Orders',
    titleHidden: true,
    draw: (period) => <Figure period={period} measure="orders" title="Orders" />,
  },
  visits: {
    title: 'Visits',
    titleHidden: true,
    draw: (period) => <Figure period={period} measure="visits" title="Visits" />,
  },
  returns: {
    title: 'Returns',
    titleHidden: true,
    draw: (period) => <Figure period={period} measure="returns" title="Returns" isLessBetter />,
  },
  days: {
    title: 'Revenue by day',
    width: 3,
    height: 2,
    draw: (period) => <Sales period={period} />,
  },
  sources: {
    title: 'Where orders come from',
    height: 2,
    draw: (period) => <Sources period={period} />,
  },
  hours: {
    title: 'When people order',
    width: 2,
    height: 2,
    draw: (period) => <Hours period={period} />,
  },
  products: {
    title: 'Products by sales',
    width: 2,
    height: 2,
    draw: (period) => <Products period={period} />,
  },
  latest: { title: 'Latest orders', width: 2, height: 2, draw: () => <Latest /> },
};
