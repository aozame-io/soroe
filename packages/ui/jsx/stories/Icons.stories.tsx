/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, spyOn } from '@soroe/soroe/test';

import { IconList } from './iconList';

/**
 * `@soroe/icons` のアイコン全部です。英語の言葉で探して、押すと import の 1 行をコピーします。
 *
 * - 1 つが 1 つの部品なので、アプリに入るのは import したものだけ
 * - 大きさも色も、周りの文字に合う。変えたいときだけ `size` と CSS の `color`
 * - 読み上げない。アイコンだけで意味を伝えるときは `label` を付ける
 */
const meta: Meta = {
  title: 'アイコン',
  component: IconList,
};
export default meta;

export const All: StoryObj = {};
export const SearchAndCopy: StoryObj = {
  play: async ({ canvas, userEvent }) => {
    const write = spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    const search = canvas.getByRole('searchbox', { name: 'Search the icons' });
    await userEvent.type(search, 'delete');
    await userEvent.click(await canvas.findByRole('button', { name: 'TrashIcon' }));
    await expect(write).toHaveBeenCalledWith("import { TrashIcon } from '@soroe/icons/react';");
    await expect(canvas.queryByRole('button', { name: 'HomeIcon' })).toBeNull();
    await userEvent.clear(search);
    await userEvent.type(search, 'arrow down');
    await expect(canvas.getByRole('button', { name: 'ArrowDownIcon' })).toBeVisible();
    await expect(canvas.queryByRole('button', { name: 'FilterIcon' })).toBeNull();
    await userEvent.clear(search);
    await expect(canvas.getByRole('button', { name: 'HomeIcon' })).toBeVisible();
  },
};
