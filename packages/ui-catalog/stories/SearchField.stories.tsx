/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';
import { SearchField, type SearchFieldProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * 検索の言葉を入れる欄です。
 *
 * - 言葉があるときだけ、消すボタンが出る。Escape でも消える
 * - ダイアログの中では、言葉があるうちの Escape は欄だけが使い、ダイアログは閉じない
 * - 目に見えるラベルを置かないときは `aria-label` を書く。`placeholder` は名前の代わりにならない
 */
const meta: Meta<SearchFieldProps> = {
  title: '部品/SearchField',
  component: SearchField,
  args: { 'aria-label': 'Search', placeholder: 'Find components' },
};
export default meta;

export const Default: StoryObj<SearchFieldProps> = {
  args: { onInput: fn() },
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    const field = canvas.getByRole('searchbox', { name: 'Search' });
    await expect(canvas.queryByRole('button', { name: 'Clear' })).toBeNull();
    await userEvent.type(field, 'tab');
    await userEvent.click(canvas.getByRole('button', { name: 'Clear' }));
    await expect(field).toHaveValue('');
    await expect(field).toHaveFocus();
    await expect(args.onInput).toHaveBeenCalledTimes(4);
    await userEvent.type(field, 'x{Escape}');
    await expect(field).toHaveValue('');
  }),
};
export const Filled: StoryObj<SearchFieldProps> = { args: { defaultValue: 'button' } };
export const Disabled: StoryObj<SearchFieldProps> = { args: { disabled: true } };
