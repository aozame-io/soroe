/** @jsxImportSource #jsx */
import { CopyIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, spyOn } from '@soroe/soroe/test';

import { Button, IconButton, NavList } from '../index';
import { IconList } from './iconList';

import s from '../../stories/layout.module.css';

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

/** An icon as another set gives it: its own size, box and stroke. */
function Star() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2L5.8 21 7 14.2l-5-4.9 6.9-1z" />
    </svg>
  );
}
/** 部品には要素のまま渡します。ほかのアイコン集のものでも、大きさと色は部品が決めるのでそろいます。 */
export const InComponents: StoryObj = {
  render: () => (
    <div className={s['row']}>
      <IconButton icon={<CopyIcon />} label="Copy" />
      <IconButton icon={<Star />} label="Add a star" />
      <Button>
        <CopyIcon /> Copy
      </Button>
      <Button>
        <Star /> Add a star
      </Button>
      <NavList
        label="Pages"
        items={[
          { title: 'Copies', href: '#copies', icon: <CopyIcon /> },
          { title: 'Stars', href: '#stars', icon: <Star /> },
        ]}
      />
    </div>
  ),
};
