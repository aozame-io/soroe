import type { Meta, StoryObj } from '@soroe/soroe';

import { orders } from '../../../shared/data';
import { tablePages, tableSorts } from '../../../shared/plays';
import { OrdersTable } from './OrdersTable';

const meta = {
  title: 'Data/OrdersTable',
  component: OrdersTable,
  parameters: { layout: 'padded' },
  args: { rows: orders, pageSize: 5 },
  argTypes: { pageSize: { control: { type: 'range', min: 3, max: 20 } } },
} satisfies Meta<typeof OrdersTable>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Empty: Story = { args: { rows: [] } };
export const AllOnOnePage: Story = { args: { pageSize: 25 } };
export const SortsByTotal: Story = { play: tableSorts };
export const Paginates: Story = { play: tablePages };
