/** @jsxImportSource #jsx */
import { BarList, type BarListProps } from '@soroe/charts/preact';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';
import { Link } from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * A ranking: names with their numbers, and a bar below each to compare them.
 *
 * - For pages by visits or products by sales, also with long names and many rows
 * - It keeps the order you give: sort it yourself, best with the largest first
 * - Every number is written, so nothing has to be pointed at
 */
const meta: Meta<BarListProps> = {
  title: 'Charts/BarList',
  component: BarList,
  args: {
    label: 'Products by sales',
    items: [
      { label: 'House blend, 200 g', value: 412 },
      { label: 'Dark roast, 200 g', value: 288 },
      { label: 'Paper filters', value: 143 },
      { label: 'Glass dripper for two to four cups', value: 61 },
    ],
  },
};
export default meta;

export const Default: StoryObj<BarListProps> = {
  play: inEnglish(async ({ canvas }) => {
    const list = canvas.getByRole('list', { name: 'Products by sales' });
    await expect(list.querySelector('li')).toHaveTextContent('House blend, 200 g 412');
  }),
};

/** With `max` 1 the bars are shares of the whole line. A `Link` as the name leads to the page of a row. */
export const Shares: StoryObj<BarListProps> = {
  args: {
    label: 'Visitors who bought something',
    max: 1,
    format: { style: 'percent' },
    items: [
      { label: <Link href="/newsletter">Newsletter</Link>, value: 0.34 },
      { label: <Link href="/search">Search</Link>, value: 0.12 },
      { label: <Link href="/ads">Ads</Link>, value: 0.04, color: 8 },
    ],
  },
};

/** `error` says what did not come, and `onRetry` adds the button that tries again. */
export const Failure: StoryObj<BarListProps> = {
  args: { items: [], error: 'The orders could not be loaded.', onRetry: fn() },
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
    await expect(args.onRetry).toHaveBeenCalledOnce();
  }),
};
