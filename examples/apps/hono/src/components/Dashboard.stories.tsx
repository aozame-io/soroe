import type { Meta, StoryObj } from '@soroe/soroe';

import { orders } from '../../../shared/data';
import { usersOk } from '../../../shared/handlers';
import { dashboardLoads } from '../../../shared/plays';
import { Dashboard } from './Dashboard';

const meta = {
  title: 'Pages/Dashboard',
  component: Dashboard,
  parameters: { layout: 'fullscreen', msw: { handlers: usersOk } },
  args: { storeName: 'Northwind Goods', orders, current: 'dashboard' },
} satisfies Meta<typeof Dashboard>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { play: dashboardLoads };
export const NoOrders: Story = { args: { orders: [] } };
export const OrdersTab: Story = { args: { current: 'orders' } };
