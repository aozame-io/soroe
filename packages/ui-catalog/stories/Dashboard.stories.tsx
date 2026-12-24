/** @jsxImportSource #jsx */
import { EllipsisIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import {
  Button,
  Dashboard,
  Empty,
  Menu,
  MenuItem,
  Stat,
  type DashboardItem,
  type DashboardProps,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

type Args = DashboardProps<DashboardItem>;

const ITEMS: DashboardItem[] = [
  { id: 'orders', title: 'Orders today', titleHidden: true },
  { id: 'failed', title: 'Failed payments', titleHidden: true },
  { id: 'wait', title: 'Average wait', titleHidden: true },
  { id: 'notes', title: 'Notes', width: 2, height: 2 },
  { id: 'tasks', title: 'Tasks', width: 2 },
];

const VALUES: Record<string, string> = { orders: '1,204', failed: '18', wait: '42 s' };
const content = ({ id, title }: DashboardItem) =>
  VALUES[id] === undefined ? (
    <span>Two bags of the house blend, to be sent on Friday.</span>
  ) : (
    <Stat label={title} value={VALUES[id]} />
  );

/**
 * Widgets side by side: numbers, charts, lists. While `editing`, people arrange it for themselves.
 *
 * - Drag the handle to move a widget, and its corner to resize it. Escape cancels
 * - The arrow keys on the handle and on the corner do the same
 * - Press the handle for buttons that do the same, for people who can use neither
 *
 * There are four columns where there is room, then two, then one, always in the same order. The
 * widgets are a list in the state of the app: `onChange` hands back the whole list, ready to be saved.
 */
const meta: Meta<Args> = {
  title: 'Components/Dashboard',
  component: Dashboard,
  args: { label: 'Overview', items: ITEMS, children: content },
};
export default meta;

function Mine({ items: first, ...props }: Args) {
  const [items, setItems] = useState([...first]);
  return <Dashboard {...props} items={items} onChange={setItems} />;
}

export const Default: StoryObj<Args> = {
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getAllByRole('heading').map((el) => el.textContent)).toEqual([
      'Orders today',
      'Failed payments',
      'Average wait',
      'Notes',
      'Tasks',
    ]);
  }),
};

export const Editing: StoryObj<Args> = {
  args: { editing: true },
  render: (args) => <Mine {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const titles = () => canvas.getAllByRole('heading').map((el) => el.textContent);
    canvas.getByRole('button', { name: 'Move Failed payments' }).focus();
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(titles().slice(0, 2)).toEqual(['Failed payments', 'Orders today']));
    await expect(canvas.getByRole('status')).toHaveTextContent('Failed payments, 1 of 5');
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Move Failed payments' })).toHaveFocus(),
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Move Failed payments' }));
    await expect(canvas.getByRole('button', { name: 'Move earlier' })).toBeVisible();
    // On a phone there is one column, and nothing to resize
    const taller = canvas.queryByRole('button', { name: 'Taller' });
    if (taller !== null) {
      await userEvent.click(taller);
      await waitFor(() =>
        expect(canvas.getByRole('status')).toHaveTextContent('Failed payments, 1 wide, 2 high'),
      );
    }
    await userEvent.click(canvas.getByRole('button', { name: 'Remove Average wait' }));
    await waitFor(() => expect(titles()).not.toContain('Average wait'));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Remove Notes' })).toHaveFocus());
  }),
};

/** `actions` puts something at the end of the line of the title, while the dashboard is not edited. */
export const Actions: StoryObj<Args> = {
  args: {
    items: ITEMS.slice(3),
    actions: ({ title }) => (
      <Menu label={title} icon={<EllipsisIcon />} align="end">
        <MenuItem title="Copy" />
      </Menu>
    ),
  },
};

/** `empty` shows when every widget is gone. */
export const NoWidgets: StoryObj<Args> = {
  args: {
    items: [],
    empty: (
      <Empty title="No widgets yet" actions={<Button>Add</Button>}>
        Add the first one.
      </Empty>
    ),
  },
};
