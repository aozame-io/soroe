/** @jsxImportSource #jsx */
import { TrashIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { Empty as Nothing, IconButton, List, type ListProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

type Order = { id: string };
const orders = (from: number, count: number): Order[] =>
  Array.from({ length: count }, (_, i) => ({ id: `Order ${String(from + i + 1)}` }));
type Args = ListProps<Order>;

/**
 * Items of one kind below each other. With `onLoadMore` they come part by part.
 *
 * - By itself at the end, or with a button (`more="button"`): take the button when a footer follows
 * - `loading` and `error` leave the items that are there, and show at the end
 * - `actions` puts a button or a menu at the end of each row
 * - Leave `onLoadMore` out once there is no more. `noMore` says so
 * - Screen readers hear that more is loading, and how many came
 */
const meta: Meta<Args> = {
  title: 'Components/List',
  component: List,
  args: { label: 'Orders', items: orders(0, 5), children: ({ id }) => id },
  argTypes: { items: { control: false } },
};
export default meta;

export const Default: StoryObj<Args> = {};

/** The text wraps, and the button stays at the end of the row. */
export const Actions: StoryObj<Args> = {
  args: {
    label: 'Tasks',
    items: [
      { id: 'Water the plants on the balcony, and those at the window of the kitchen too' },
      { id: 'Buy milk' },
    ],
    actions: ({ id }) => <IconButton icon={<TrashIcon />} label={`Delete ${id}`} />,
  },
};

/** Three parts of five. The third one fails once. */
function Parts(props: Args) {
  const [items, setItems] = useState(props.items);
  const [state, setState] = useState<'idle' | 'loading' | 'failed'>('idle');
  const [isTried, setIsTried] = useState(false);
  const load = (): void => {
    setState('loading');
    setTimeout(() => {
      if (items.length >= 10 && !isTried) {
        setIsTried(true);
        setState('failed');
        return;
      }
      setItems((now) => [...now, ...orders(now.length, 5)]);
      setState('idle');
    }, 400);
  };
  return (
    <List
      {...props}
      items={items}
      loading={state === 'loading'}
      error={state === 'failed' ? 'The orders did not load.' : undefined}
      onRetry={load}
      onLoadMore={items.length < 15 ? load : undefined}
      noMore="No more orders"
    />
  );
}

/** Press the button for the next part. A footer below stays in reach. */
export const LoadMoreButton: StoryObj<Args> = {
  args: { more: 'button' },
  render: (args) => <Parts {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const more = canvas.getByRole('button', { name: 'Load more' });
    await userEvent.click(more);
    await waitFor(() => expect(canvas.getAllByRole('listitem')).toHaveLength(10));
    await expect(more).toHaveFocus();
    await userEvent.click(more);
    const again = await canvas.findByRole('button', { name: 'Try again' });
    await expect(again).toHaveFocus();
    await userEvent.click(again);
    await waitFor(() => expect(canvas.getAllByRole('listitem')).toHaveLength(15));
    await expect(canvas.getByText('No more orders')).toBeVisible();
  }),
};

/** The next part comes when the end is in sight. */
export const InfiniteScroll: StoryObj<Args> = {
  render: (args) => <Parts {...args} />,
  play: inEnglish(async ({ canvas }) => {
    await waitFor(() => expect(canvas.getAllByRole('listitem').length).toBeGreaterThan(5));
  }),
};

export const Loading: StoryObj<Args> = { args: { items: [], loading: true } };
export const Failure: StoryObj<Args> = {
  args: { error: 'The orders did not load.', onRetry: () => undefined },
};
export const Empty: StoryObj<Args> = {
  args: { items: [], empty: <Nothing>No orders yet</Nothing> },
};
