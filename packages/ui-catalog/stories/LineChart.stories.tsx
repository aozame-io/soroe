/** @jsxImportSource #jsx */
import { LineChart, type LineChartProps } from '@soroe/charts/preact';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';

import { DAYS, MONTHS, THIS_WEEK } from './chartData';
import { inEnglish } from './language';

/**
 * How numbers change along an order, most often time: one line for each series.
 *
 * - The numbers of all series show for the place the pointer is at, without any script. They are also
 *   in the table under "Data table", which is what screen readers read
 * - The axis starts at zero unless `min` says otherwise
 * - Two measures of different size, such as visits and a rate, are two charts: there is one value axis
 */
const meta: Meta<LineChartProps> = {
  title: 'Charts/LineChart',
  component: LineChart,
  args: {
    label: 'Orders and returns by month',
    data: MONTHS,
    x: 'month',
    xLabel: 'Month',
    series: [
      { key: 'orders', label: 'Orders' },
      { key: 'returns', label: 'Returns' },
    ],
  },
};
export default meta;

export const Default: StoryObj<LineChartProps> = {
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('figure', { name: 'Orders and returns by month' })).toBeVisible();
    await expect(canvas.getByRole('table', { hidden: true })).toHaveTextContent('Jun59047');
  }),
};

/** One series with `area`: a light fill down to zero. */
export const Area: StoryObj<LineChartProps> = {
  args: {
    label: 'Orders by month',
    area: true,
    series: [{ key: 'orders', label: 'Orders' }],
  },
};

/**
 * Rows without a number leave a gap in the line: nothing is made up for them. With many rows only
 * some names are written.
 */
export const Gaps: StoryObj<LineChartProps> = {
  args: {
    label: 'Visits and sign-ups by day',
    data: DAYS,
    x: 'day',
    xLabel: 'Day',
    series: [
      { key: 'visits', label: 'Visits' },
      { key: 'signups', label: 'Sign-ups' },
    ],
  },
};

/** `min` and `max` set the ends of the axis, and `format` writes the numbers: here as percent. */
export const Percent: StoryObj<LineChartProps> = {
  args: {
    label: 'Share of orders that came back',
    data: MONTHS.map(({ month, orders, returns }) => ({ month, share: returns / orders })),
    series: [{ key: 'share', label: 'Returned', color: 2 }],
    format: { style: 'percent', maximumFractionDigits: 1 },
    max: 0.1,
  },
};

/** `dashed` breaks the line of a series: here last week, to compare this one with. */
export const Before: StoryObj<LineChartProps> = {
  args: {
    label: 'Orders this week and last week',
    data: THIS_WEEK,
    x: 'day',
    xLabel: 'Day',
    series: [
      { key: 'now', label: 'This week' },
      { key: 'before', label: 'Last week', color: 7, dashed: true },
    ],
  },
};
