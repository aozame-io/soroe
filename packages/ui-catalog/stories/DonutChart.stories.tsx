/** @jsxImportSource #jsx */
import { DonutChart, type DonutChartProps } from '@soroe/charts/preact';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';

import { SOURCES } from './chartData';
import { inEnglish } from './language';

/**
 * The parts of a whole as a ring, with the number and the share of each part beside it.
 *
 * - For up to about six parts whose sum means something. Put small ones together as "Other"
 * - To compare many things, take `BarList`: lengths are easier to compare than angles
 * - The list beside the ring has every number, so nothing has to be pointed at. It is also what
 *   screen readers read
 */
const meta: Meta<DonutChartProps> = {
  title: 'Charts/DonutChart',
  component: DonutChart,
  args: { label: 'Orders by where they came from', items: SOURCES, totalLabel: 'orders' },
};
export default meta;

export const Default: StoryObj<DonutChartProps> = {
  play: inEnglish(async ({ canvas }) => {
    const parts = canvas.getAllByRole('listitem').map((el) => el.textContent);
    await expect(parts).toEqual(['Online 430 72.9%', 'Store 140 23.7%', 'Phone 20 3.4%']);
  }),
};

/** `total` says something else in the middle, and `color` picks the colors: here how far a goal is. */
export const Reached: StoryObj<DonutChartProps> = {
  args: {
    label: 'Goal of the month',
    total: '64%',
    totalLabel: 'of the goal',
    items: [
      { label: 'Sold', value: 320, color: 3 },
      { label: 'Left', value: 180, color: 'var(--soroe-border)' },
    ],
  },
};

/** While the numbers are on their way, `loading` says so where the ring will be, as high as it. */
export const Loading: StoryObj<DonutChartProps> = {
  args: { items: [], loading: 'Loading the orders' },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('figure')).toHaveAttribute('aria-busy', 'true');
    await expect(canvas.getByRole('status')).toHaveTextContent('Loading the orders');
  }),
};
