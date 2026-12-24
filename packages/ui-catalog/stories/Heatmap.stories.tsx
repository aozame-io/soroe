/** @jsxImportSource #jsx */
import { Heatmap, type HeatmapProps } from '@soroe/charts/preact';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';

import { BUSY, HOURS } from './chartData';
import { inEnglish } from './language';

/**
 * Where two things meet, by color: orders by weekday and hour, or how many came back in which week.
 *
 * - The stronger the color, the larger the number, in five steps. It is for patterns: the exact number
 *   shows when the pointer is on a field
 * - A dashed field is a gap. Nothing was counted there, which is not the same as zero
 * - The numbers are also in the table under "Data table", which is what screen readers read
 */
const meta: Meta<HeatmapProps> = {
  title: 'Charts/Heatmap',
  component: Heatmap,
  args: { label: 'Orders by day and hour', columns: HOURS, rows: BUSY, rowLabel: 'Weekday' },
};
export default meta;

export const Default: StoryObj<HeatmapProps> = {
  play: inEnglish(async ({ canvas }) => {
    const table = canvas.getByRole('table', { hidden: true });
    await expect(table.querySelectorAll('tbody tr')).toHaveLength(7);
  }),
};

/** Shares from 0 to 100%, in another of the chart colors: who still orders weeks after the first time. */
export const Percent: StoryObj<HeatmapProps> = {
  args: {
    label: 'Customers who came back',
    columns: ['0', '1', '2', '3', '4'],
    rowLabel: 'Month',
    rows: [
      { label: 'Jan', values: [1, 0.62, 0.48, 0.41, 0.37] },
      { label: 'Feb', values: [1, 0.58, 0.44, 0.39, null] },
      { label: 'Mar', values: [1, 0.66, 0.52, null, null] },
      { label: 'Apr', values: [1, 0.71, null, null, null] },
    ],
    min: 0,
    max: 1,
    color: 3,
    format: { style: 'percent' },
  },
};

/** Numbers that are already there stay while newer ones are on their way, and the words are below. */
export const Loading: StoryObj<HeatmapProps> = {
  args: { loading: 'Loading the orders' },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('figure')).toHaveAttribute('aria-busy', 'true');
    await expect(canvas.getByRole('table', { hidden: true })).toBeInTheDocument();
  }),
};
