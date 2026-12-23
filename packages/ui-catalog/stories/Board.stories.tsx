/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { Avatar, Badge, Board, type BoardProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

import s from './layout.module.css';

type Task = { id: string; title: string; column: string; owner?: string; kind?: string };
type Args = BoardProps<Task>;

const COLUMNS = [
  { id: 'todo', title: 'To do' },
  { id: 'doing', title: 'Doing' },
  { id: 'done', title: 'Done' },
];
const TASKS: Task[] = [
  { id: 'a', title: 'Buy milk', column: 'todo', owner: 'Ada Lovelace', kind: 'Home' },
  { id: 'b', title: 'Water the plants', column: 'todo', owner: 'Grace Hopper', kind: 'Home' },
  { id: 'c', title: 'Call Ada', column: 'todo', owner: 'Alan Turing', kind: 'Work' },
  { id: 'd', title: 'Send the invoice', column: 'doing', owner: 'Ada Lovelace', kind: 'Work' },
  { id: 'e', title: 'Book the flights', column: 'done', owner: 'Grace Hopper', kind: 'Work' },
];

/**
 * Cards in columns, such as tasks by their state. A card moves in three ways.
 *
 * - Drag the handle, also to another column. Escape cancels
 * - On the handle, the arrow keys: up and down in the column, left and right to the column beside it
 * - Press the handle for buttons that do the same, for people who can use neither
 *
 * The cards are one list in the state of the app, each with the id of its column. `onMove` hands
 * back the whole list.
 */
const meta: Meta<Args> = {
  title: 'Components/Board',
  component: Board,
  args: { label: 'Tasks', columns: COLUMNS, items: TASKS },
};
export default meta;

function Tasks({ items: first, ...props }: Args) {
  const [items, setItems] = useState([...first]);
  return <Board {...props} items={items} onMove={setItems} />;
}

const titlesIn = (root: HTMLElement, column: string): (string | null)[] =>
  [...root.querySelectorAll(`[role="group"][aria-label="${column}"] li`)].map(
    (el) => el.textContent,
  );

export const Default: StoryObj<Args> = {
  render: (args) => <Tasks {...args} />,
  play: inEnglish(async ({ canvas, canvasElement, userEvent }) => {
    const handle = () => canvas.getByRole('button', { name: 'Move Buy milk' });
    await userEvent.click(handle());
    await userEvent.click(await canvas.findByRole('button', { name: 'Move to Doing' }));
    await waitFor(() =>
      expect(titlesIn(canvasElement, 'Doing')).toEqual(['Buy milk', 'Send the invoice']),
    );
    await expect(canvas.getByRole('status')).toHaveTextContent('Buy milk, Doing, 1 of 2');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Move to Done' })).toHaveFocus());
    handle().focus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() =>
      expect(titlesIn(canvasElement, 'Doing')).toEqual(['Send the invoice', 'Buy milk']),
    );
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() =>
      expect(titlesIn(canvasElement, 'Done')).toEqual(['Book the flights', 'Buy milk']),
    );
    await waitFor(() => expect(handle()).toHaveFocus());
  }),
};

/** `children` draws a card: here with who does it and what it is about. */
export const Cards: StoryObj<Args> = {
  render: (args) => (
    <Tasks {...args}>
      {({ title, owner = '', kind = '' }) => (
        <div className={s['ticket']}>
          <span>{title}</span>
          <span className={s['about']}>
            <Badge>{kind}</Badge>
            <Avatar name={owner} size="s" />
          </span>
        </div>
      )}
    </Tasks>
  ),
};

/** A column may be empty: a card goes into it as into any other. */
export const EmptyColumn: StoryObj<Args> = {
  args: { items: TASKS.filter(({ column }) => column !== 'doing') },
  render: (args) => <Tasks {...args} />,
};
