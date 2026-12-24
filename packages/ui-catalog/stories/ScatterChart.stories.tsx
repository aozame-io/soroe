/** @jsxImportSource #jsx */
import { ScatterChart, type ScatterChartProps } from '@soroe/charts/preact';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, userEvent, waitFor } from '@soroe/soroe/test';

import { inEnglish } from './language';
import { pullRequests, PULLS } from './scatterData';

/**
 * How two measures go together: one point for each thing, such as the size of a pull request and the
 * hours until it was merged.
 *
 * - A point says its name and numbers when the pointer is near it. A click chooses it, and a tap
 *   chooses the nearest one
 * - With the keyboard, the left and right arrows go through the points along one axis, up and down
 *   along the other. Escape lets the point go
 * - Kinds of points differ by color and by shape: filled dots and rings
 * - All the numbers are also in the table under "Data table"
 */
const meta: Meta<ScatterChartProps> = {
  title: 'Charts/ScatterChart',
  component: ScatterChart,
  args: {
    label: 'Pull requests by size and time to merge',
    data: PULLS,
    name: 'name',
    nameLabel: 'Pull request',
    x: { key: 'lines', label: 'Lines changed', log: true },
    y: { key: 'hours', label: 'Hours until merged', log: true },
    group: 'kind',
    series: [
      { key: 'feature', label: 'Feature' },
      { key: 'fix', label: 'Fix' },
    ],
    onSelect: fn(),
  },
};
export default meta;

export const Default: StoryObj<ScatterChartProps> = {
  play: inEnglish(async ({ args, canvas, step }) => {
    const list = await canvas.findByRole('listbox', { name: args.label });
    await step('The arrow keys choose a point', async () => {
      list.focus();
      await userEvent.keyboard('{End}');
      await expect(args.onSelect).toHaveBeenCalledTimes(1);
      await waitFor(async () => {
        await expect(canvas.getByRole('option', { selected: true })).toHaveTextContent('Lines');
      });
    });
    await step('Escape lets it go', async () => {
      await userEvent.keyboard('{Escape}');
      await expect(args.onSelect).toHaveBeenLastCalledWith(null, undefined);
    });
  }),
};

/** `highlight` makes some points stand out and says in the legend what they are. A line marks a goal. */
export const Highlighted: StoryObj<ScatterChartProps> = {
  args: {
    highlight: { label: 'Open for more than two days', when: (row) => Number(row['hours']) > 48 },
    marks: [{ value: 24, label: 'Goal: one day' }],
    selected: '62',
  },
};

/** A thousand points, in a higher plot. Where many are in one place, it is darker. */
export const Thousand: StoryObj<ScatterChartProps> = {
  args: { data: pullRequests(1000), height: 320 },
};

/** Without `log`, equal steps are equal amounts. Zero is on the axis when `min` says so. */
export const Linear: StoryObj<ScatterChartProps> = {
  args: {
    data: PULLS.filter(({ lines, hours }) => lines < 200 && hours < 24),
    x: { key: 'lines', label: 'Lines changed', min: 0 },
    y: { key: 'hours', label: 'Hours until merged', min: 0 },
    series: [{ key: 'feature', label: 'Feature', color: 3 }],
  },
};
