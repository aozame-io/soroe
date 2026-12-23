/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { Pagination, type PaginationProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * Links to the other pages of a long list.
 *
 * - They are links with an address in `href`: they open in a new tab, and work without JavaScript
 * - To change the list without loading the page, pass `onChange` too. When the content has changed,
 *   move the focus to the heading of the list
 */
const meta: Meta<PaginationProps> = {
  title: 'Components/Pagination',
  component: Pagination,
  args: {
    label: 'Pages',
    page: 5,
    count: 12,
    href: (page) => `#page-${String(page)}`,
  },
  argTypes: { href: { control: false } },
};
export default meta;

function Pages({ page: first, ...props }: PaginationProps) {
  const [page, setPage] = useState(first);
  return <Pagination {...props} page={page} onChange={setPage} />;
}

export const Default: StoryObj<PaginationProps> = {
  render: (args) => <Pages {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('link', { name: '5' })).toHaveAttribute('aria-current', 'page');
    await userEvent.click(canvas.getByRole('link', { name: 'Next page' }));
    await expect(await canvas.findByRole('link', { name: '7' })).toBeVisible();
    await expect(canvas.getByRole('link', { name: '6' })).toHaveAttribute('aria-current', 'page');
  }),
};
export const FirstPage: StoryObj<PaginationProps> = {
  args: { page: 1, count: 3 },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Previous page' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  }),
};
