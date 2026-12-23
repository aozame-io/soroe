import type { Meta, StoryObj } from '@soroe/soroe';

import { orders } from '../lib/orders';
import { OrdersTable } from './OrdersTable';

const meta = {
  title: 'Components/OrdersTable',
  component: OrdersTable,
  args: { orders: orders.slice(0, 12), pageSize: 5 },
  argTypes: { pageSize: { control: { type: 'range', min: 1, max: 12 } } },
  parameters: {
    layout: 'padded',
    tools: ['measure', 'inspect', 'density'],
    devtools: { disable: false },
    tryThis: {
      feature: 'Measure and inspect',
      steps: [
        'Press M and hover a cell: its margin, border, padding and size.',
        'With M on, drag across the table to measure any distance, or click a ruler to leave a guide line.',
        'Still with M: point at one cell, hold Alt and move to another. You see the gap between them.',
        'Press I and hover again: fonts, colors and contrast.',
        'Toolbar: outline every element of the table.',
        'Density menu: a menu this project adds to the toolbar itself.',
      ],
      docs: 'essentials/measure-and-outline',
    },
  },
} satisfies Meta<typeof OrdersTable>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Compact: Story = { globals: { density: 'compact' } };
export const Empty: Story = { args: { orders: [] } };
