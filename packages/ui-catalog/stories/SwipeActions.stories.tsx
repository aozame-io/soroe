/** @jsxImportSource #jsx */
import { ArchiveIcon, TrashIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { SwipeActions, type SwipeActionsProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * A row of a list with actions behind it, as phone apps have them.
 *
 * - A finger pushes the row aside to show them. The button at the end of the row shows them too, so
 *   the mouse, the keyboard and screen readers need no swipe. Escape puts the row back
 * - One to three actions, with words. What cannot be undone still asks first, with a `ConfirmDialog`
 * - Put each row into an `<li>` of your own list
 */
const meta: Meta<SwipeActionsProps> = {
  title: 'Components/SwipeActions',
  component: SwipeActions,
  argTypes: { actions: { control: false }, children: { control: false } },
};
export default meta;

const TASKS = ['Buy milk', 'Water the plants', 'Call Ada'];

function Tasks() {
  const [tasks, setTasks] = useState(TASKS);
  const [said, setSaid] = useState('');
  const take = (task: string, done: string): void => {
    setTasks(tasks.filter((one) => one !== task));
    setSaid(done);
  };
  return (
    <>
      <ul style={{ margin: 0, padding: 0, listStyle: 'none', maxWidth: '420px' }}>
        {tasks.map((task) => (
          <li key={task} style={{ borderBottom: '1px solid var(--soroe-border)' }}>
            <SwipeActions
              label={`Actions for ${task}`}
              actions={[
                { label: 'Archive', icon: <ArchiveIcon />, onPress: () => take(task, 'Archived.') },
                {
                  label: 'Delete',
                  icon: <TrashIcon />,
                  tone: 'danger',
                  onPress: () => take(task, 'Deleted.'),
                },
              ]}
            >
              <div style={{ padding: 'var(--soroe-space-l) var(--soroe-space-m)' }}>{task}</div>
            </SwipeActions>
          </li>
        ))}
      </ul>
      <p role="status">{said}</p>
    </>
  );
}

export const Default: StoryObj<SwipeActionsProps> = {
  render: () => <Tasks />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const more = canvas.getByRole('button', { name: 'Actions for Buy milk' });
    await expect(canvas.queryByRole('button', { name: 'Archive' })).toBeNull();
    await userEvent.click(more);
    await expect(more).toHaveAttribute('aria-expanded', 'true');
    await expect(canvas.getByRole('button', { name: 'Archive' })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    await expect(more).toHaveFocus();
    await userEvent.click(more);
    await userEvent.click(canvas.getByRole('button', { name: 'Archive' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('Archived.');
    await expect(canvas.queryByText('Buy milk')).toBeNull();
  }),
};
/** Shown with its actions. The automatic checks look at their colors too. */
export const Open: StoryObj<SwipeActionsProps> = {
  render: () => <Tasks />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Actions for Water the plants' }));
    await expect(canvas.getByRole('button', { name: 'Delete' })).toBeVisible();
  }),
};
