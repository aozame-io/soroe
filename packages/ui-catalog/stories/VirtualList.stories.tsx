/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { VirtualList, type VirtualListProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

type Line = { id: string };
const LINES: Line[] = Array.from({ length: 10_000 }, (_, i) => ({ id: `Line ${String(i + 1)}` }));

/**
 * Draws only the visible part of a list with thousands of items.
 *
 * - All rows have the same height (`itemHeight`)
 * - Find in page does not see the other rows: add a field to filter
 * - Up to a few hundred items, a plain list is better
 * - Screen readers hear which item of how many it is
 */
const meta: Meta<VirtualListProps<Line>> = {
  title: 'Components/VirtualList',
  component: VirtualList,
  args: { label: 'Lines', items: LINES, itemHeight: 32, height: 200, children: ({ id }) => id },
  argTypes: { items: { control: false } },
};
export default meta;

export const Default: StoryObj<VirtualListProps<Line>> = {
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getAllByRole('listitem').length).toBeLessThan(20);
    canvas.getByRole('region', { name: 'Lines' }).scrollTop = 32 * 5000;
    const line = await canvas.findByText('Line 5001');
    await waitFor(() => expect(line).toBeVisible());
    await expect(line).toHaveAttribute('aria-posinset', '5001');
  }),
};

function Growing(props: VirtualListProps<Line>) {
  const [count, setCount] = useState(50);
  const [isLoading, setIsLoading] = useState(false);
  const load = (): void => {
    setIsLoading(true);
    setTimeout(() => {
      setCount(count + 50);
      setIsLoading(false);
    }, 300);
  };
  return (
    <VirtualList
      {...props}
      items={props.items.slice(0, count)}
      loading={isLoading}
      onLoadMore={count < 200 ? load : undefined}
      noMore="No more lines"
    />
  );
}

/** More lines come when the end of the list is in sight. */
export const InfiniteScroll: StoryObj<VirtualListProps<Line>> = {
  render: (args) => <Growing {...args} />,
  play: inEnglish(async ({ canvas }) => {
    const box = canvas.getByRole('region', { name: 'Lines' });
    box.scrollTop = box.scrollHeight;
    await waitFor(() => expect(box.scrollHeight).toBeGreaterThan(32 * 60));
  }),
};
