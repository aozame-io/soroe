import { assert, find, fn, type, waitFor, type Meta, type StoryObj } from '@soroe/soroe';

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
    await step('type and submit', async () => {
      await type(find(canvasElement, 'input', HTMLInputElement), 'Bread');
      find(canvasElement, 'button[type="submit"]').click();
    });
    await step('is listed', async () => {
      await waitFor(() => {
        assert(canvasElement.querySelectorAll('li').length === 2, 'expected 2 items');
      });
    });
  },
};
