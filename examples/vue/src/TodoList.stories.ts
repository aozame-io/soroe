import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, userEvent, waitFor, within } from '@soroe/soroe/test';

import TodoList from './TodoList.vue';

type Args = { title: string; initial: string[]; limit: number; onAdd: (item: string) => void };

/** Changing `title` or `limit` in Controls patches the mounted component, so added items stay. */
const meta: Meta<Args> = {
  title: 'vue/TodoList',
  component: TodoList,
  args: { title: 'Groceries', initial: ['Milk'], limit: 5, onAdd: fn() },
  argTypes: { limit: { control: { type: 'range', min: 1, max: 10 } } },
};
export default meta;

type Story = StoryObj<Args>;

export const Default: Story = {};
export const Full: Story = { args: { initial: ['Milk', 'Eggs'], limit: 2 } };

export const AddsAnItem: Story = {
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    await step('type and submit', async () => {
      await userEvent.type(canvas.getByRole('textbox'), 'Bread{Enter}');
    });
    await step('is listed', async () => {
      await waitFor(() => expect(canvas.getAllByRole('listitem')).toHaveLength(2));
    });
  },
};
