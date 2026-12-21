import type { Meta, StoryObj } from '@soroe/soroe';
import { html } from 'lit';

import { orders, type Order } from '../../../shared/data';
import { tablePages, tableSorts } from '../../../shared/plays';
import './OrdersTable';

type Args = { rows: Order[]; pageSize: number };

const meta = {
  title: 'Data/OrdersTable',
  component: 'ui-orders-table',
  parameters: { layout: 'padded' },
  args: { rows: orders, pageSize: 5 },
  argTypes: { pageSize: { control: { type: 'range', min: 3, max: 20 } } },
  render: (a) => html`<ui-orders-table .rows=${a.rows} .pageSize=${a.pageSize}></ui-orders-table>`,
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {};
export const Empty: Story = { args: { rows: [] } };
export const AllOnOnePage: Story = { args: { pageSize: 25 } };
export const SortsByTotal: Story = { play: tableSorts };
export const Paginates: Story = { play: tablePages };
