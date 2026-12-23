/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { SortableList, type SortableListProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

type Task = { id: string; title: string };
type Args = SortableListProps<Task>;

/**
 * A list that people put in their own order, in three ways.
 *
 * - Drag the handle. Escape cancels
 * - On the handle, up and down arrows, Home and End
 * - Press the handle for buttons that move it up and down, for people who can use neither
 */
const meta: Meta<Args> = {
  title: 'Components/SortableList',
  component: SortableList,
  args: {
    label: 'Tasks',
    items: ['Buy milk', 'Water the plants', 'Call Ada'].map((title) => ({ id: title, title })),
  },
};
export default meta;

function Tasks({ items: first, ...props }: Args) {
  const [items, setItems] = useState([...first]);
  return <SortableList {...props} items={items} onOrder={setItems} />;
}

export const Default: StoryObj<Args> = {
  render: (args) => <Tasks {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const titles = () => canvas.getAllByRole('listitem').map((el) => el.textContent);
    const handle = canvas.getByRole('button', { name: 'Move Buy milk' });
    await userEvent.click(handle);
    await userEvent.click(await canvas.findByRole('button', { name: 'Move down' }));
    await waitFor(() => expect(titles()).toEqual(['Water the plants', 'Buy milk', 'Call Ada']));
    handle.focus();
    await userEvent.keyboard('{End}');
    await waitFor(() => expect(titles()).toEqual(['Water the plants', 'Call Ada', 'Buy milk']));
    await waitFor(() => expect(handle).toHaveFocus());
    await expect(canvas.getByRole('status')).toHaveTextContent('Buy milk, 3 of 3');
  }),
};
