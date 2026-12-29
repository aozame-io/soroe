import { Card } from '@najimu/ui/react';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';

import { tasks } from '../lib/tasks';
import { TasksTable } from './TasksTable';

const meta = {
  title: 'Components/TasksTable',
  component: TasksTable,
  decorators: [
    (Story) => (
      <Card>
        <Story />
      </Card>
    ),
  ],
  args: { tasks: tasks.slice(0, 12), pageSize: 5, onOpenTask: fn() },
  argTypes: { pageSize: { control: { type: 'range', min: 1, max: 12 } } },
  parameters: {
    layout: 'padded',
    tryThis: {
      feature: 'Measure and inspect',
      steps: [
        'Press M and hover a cell: its margin, border, padding and size.',
        'With M on, drag across the table to measure any distance, or click a ruler to leave a guide line.',
        'Still with M: point at one cell, hold Alt and move to another. You see the gap between them.',
        'Press I and hover again: fonts, colors and contrast.',
        'Toolbar: outline every element of the table.',
      ],
      docs: 'essentials/measure-and-outline',
    },
  },
} satisfies Meta<typeof TasksTable>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const OpensATask: Story = {
  // The test looks for English words
  globals: { locale: 'en' },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('link', { name: 'Redraw the icons' }));
    await expect(args.onOpenTask).toHaveBeenCalledWith('#1417');
  },
};
export const Empty: Story = { args: { tasks: [] } };
