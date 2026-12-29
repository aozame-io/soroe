import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';

import { tasks } from '../lib/tasks';
import { openPage, openTask } from './links';
import { Tasks } from './Tasks';

const meta = {
  title: 'Pages/Tasks',
  component: Tasks,
  tags: ['status:ready'],
  args: { tasks, onOpen: openPage, onOpenTask: openTask },
  // The data: long lists are no use as controls
  argTypes: { tasks: { table: { disable: true } } },
  parameters: {
    layout: 'fullscreen',
    tryThis: {
      feature: 'Links between stories',
      steps: ['Click the menu of the page: each page is a story, and the stories open each other.'],
      docs: 'addons/bundled/links',
    },
  },
} satisfies Meta<typeof Tasks>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const NoTasks: Story = { args: { tasks: [] } };
export const Phone: Story = { globals: { viewport: { value: 'phone', isRotated: false } } };
export const FilterByStatus: Story = {
  // The test looks for English words
  globals: { locale: 'en' },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('1–12 of 112');
    await userEvent.click(canvas.getByRole('button', { name: 'Blocked' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('1–12 of 16');
  },
};
