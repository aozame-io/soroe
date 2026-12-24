/** @jsxImportSource #jsx */
import { BarChart, type BarChartProps } from '@soroe/charts/preact';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';

import { DAYS, MONTHS, QUARTERS } from './chartData';
import { inEnglish } from './language';

/**
 * Amounts side by side: one group of bars for each row of `data`.
 *
 * - The numbers show when the pointer is on a group, without any script. They are also in the table
 *   under "Data table", which is what screen readers read
 * - The series take the eight chart colors in order. Their names are in the legend, so color is never
 *   the only sign
 * - It comes from `@soroe/charts`, a package of its own beside `@soroe/ui`
 */
const meta: Meta<BarChartProps> = {
  title: 'Charts/BarChart',
  component: BarChart,
  args: {
    label: 'Orders by month',
    data: MONTHS,
    x: 'month',
    series: [{ key: 'orders', label: 'Orders' }],
    xLabel: 'Month',
  },
};
export default meta;

export const Default: StoryObj<BarChartProps> = {
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('figure', { name: 'Orders by month' })).toBeVisible();
    // The table has every number, also while it is closed
    const table = canvas.getByRole('table', { hidden: true });
    await expect(table.querySelectorAll('tbody tr')).toHaveLength(6);
    await expect(table.querySelector('tbody td')).toHaveTextContent('420');
  }),
};

/** Two series stand side by side in each group, and the legend says which is which. */
export const Grouped: StoryObj<BarChartProps> = {
  args: {
    label: 'Orders and returns by month',
    series: [
      { key: 'orders', label: 'Orders' },
      { key: 'returns', label: 'Returns' },
    ],
  },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('list')).toHaveTextContent('OrdersReturns');
  }),
};

/** With `stacked`, the series are parts of one bar: its height is their sum. */
export const Stacked: StoryObj<BarChartProps> = {
  args: {
    label: 'Orders by month and by where they came from',
    stacked: true,
    series: [
      { key: 'online', label: 'Online' },
      { key: 'store', label: 'Store' },
      { key: 'phone', label: 'Phone' },
    ],
  },
};

/** `marks` draws a line at a number that matters. The axis reaches it, and screen readers get it too. */
export const Goal: StoryObj<BarChartProps> = {
  args: { marks: [{ value: 550, label: 'Goal' }] },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByText('Goal: 550')).toBeInTheDocument();
  }),
};

/** Numbers below zero go down from the zero line. `format` writes them as money. */
export const BelowZero: StoryObj<BarChartProps> = {
  args: {
    label: 'Profit by quarter',
    data: QUARTERS,
    x: 'quarter',
    xLabel: 'Quarter',
    series: [{ key: 'profit', label: 'Profit', color: 3 }],
    format: { style: 'currency', currency: 'USD', maximumFractionDigits: 0 },
  },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('table', { hidden: true })).toHaveTextContent('-$3,200');
  }),
};

/**
 * With many rows the bars get thin and only some names are written, fewer still in a narrow place.
 * A row without a number has no bar.
 */
export const ManyRows: StoryObj<BarChartProps> = {
  args: {
    label: 'Visits by day',
    data: DAYS,
    x: 'day',
    xLabel: 'Day',
    series: [{ key: 'visits', label: 'Visits' }],
    table: false,
  },
};

/**
 * While the numbers are on their way, `loading` says so where the plot will be, as high as it.
 * Rows that are already there stay, and the words are below them.
 */
export const Loading: StoryObj<BarChartProps> = {
  args: { data: [], loading: 'Loading the orders' },
  play: inEnglish(async ({ canvas }) => {
    const chart = canvas.getByRole('figure', { name: 'Orders by month' });
    await expect(chart).toHaveAttribute('aria-busy', 'true');
    await expect(canvas.getByRole('status')).toHaveTextContent('Loading the orders');
  }),
};

/** `error` says what did not come, and `onRetry` adds the button that tries again. */
export const Failure: StoryObj<BarChartProps> = {
  args: { data: [], error: 'The orders could not be loaded.', onRetry: fn() },
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
    await expect(args.onRetry).toHaveBeenCalledOnce();
  }),
};
