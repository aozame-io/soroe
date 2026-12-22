/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';

import { useState } from '#jsx';

import { SortableList, type SortableListProps } from '../index';

type Task = { id: string; title: string };
type Args = SortableListProps<Task>;

/**
 * 使う人が並べ替える一覧です。やり方は 3 つあります。
 *
 * - 持ち手をつかんで動かす。Escape でやめる
 * - 持ち手の上で、上下の矢印と Home・End
 * - 持ち手を押すと出る、上と下のボタン（つかむのもキーも使えない人のため）
 */
const meta: Meta<Args> = {
  title: '部品/SortableList',
  component: SortableList,
  args: {
    label: 'Tasks',
    items: ['Buy milk', 'Water the plants', 'Call Ada'].map((title) => ({ id: title, title })),
    moveLabel: (title) => `Move ${title}`,
    upLabel: 'Up',
    downLabel: 'Down',
    movedText: (title, place, count) => `${title}, ${String(place)} of ${String(count)}`,
  },
};
export default meta;

function Tasks({ items: first, ...props }: Args) {
  const [items, setItems] = useState([...first]);
  return <SortableList {...props} items={items} onOrder={setItems} />;
}

export const Default: StoryObj<Args> = {
  render: (args) => <Tasks {...args} />,
  play: async ({ canvas, userEvent }) => {
    const titles = () => canvas.getAllByRole('listitem').map((el) => el.textContent);
    const handle = canvas.getByRole('button', { name: 'Move Buy milk' });
    await userEvent.click(handle);
    await userEvent.click(await canvas.findByRole('button', { name: 'Down' }));
    await waitFor(() => expect(titles()).toEqual(['Water the plants', 'Buy milk', 'Call Ada']));
    handle.focus();
    await userEvent.keyboard('{End}');
    await waitFor(() => expect(titles()).toEqual(['Water the plants', 'Call Ada', 'Buy milk']));
    await waitFor(() => expect(handle).toHaveFocus());
    await expect(canvas.getByRole('status')).toHaveTextContent('Buy milk, 3 of 3');
  },
};
