/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { Pagination, type PaginationProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * 長い一覧の、ほかのページへの行き先です。
 *
 * - 中身はリンク。`href` に住所を書くので、新しいタブでも開け、JavaScript が無くても動く
 * - ページを読み直さずに替えるときは `onChange` も渡す。中身が替わったら、一覧の見出しへフォーカスを移す
 */
const meta: Meta<PaginationProps> = {
  title: '部品/Pagination',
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
