import type { Meta, StoryObj } from '@soroe/soroe';
import { html } from 'lit';

import { orders, type Order } from '../../../shared/data';
import { usersOk } from '../../../shared/handlers';
import { dashboardLoads } from '../../../shared/plays';
import './Dashboard';

type Args = { storeName: string; orders: Order[]; current: 'dashboard' | 'orders' | 'products' };

const meta = {
  title: 'Pages/Dashboard',
  component: 'ui-dashboard',
  parameters: { layout: 'fullscreen', msw: { handlers: usersOk } },
  args: { storeName: 'Northwind Goods', orders, current: 'dashboard' },
  render: (a) =>
    html`<ui-dashboard
      storeName=${a.storeName}
      .orders=${a.orders}
      current=${a.current}
    ></ui-dashboard>`,
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<Args>;

export const Default: Story = { play: dashboardLoads };
export const NoOrders: Story = { args: { orders: [] } };
export const OrdersTab: Story = { args: { current: 'orders' } };
