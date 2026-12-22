/** @jsxImportSource #jsx */
import { BellIcon, CopyIcon, HeartIcon, SettingsIcon, type IconProps } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, spyOn } from '@soroe/soroe/test';
import { Button, IconButton, NavList } from '@soroe/ui/preact';

import { IconList } from './iconList';
import { inEnglish } from './language';

import lines from './iconList.module.css';
import s from './layout.module.css';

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
  play: inEnglish(async ({ canvas, userEvent }) => {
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
  }),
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

/** 大きさ・色・線の太さ・読み上げの名前は、1 つずつ props で変えられます。書かなければ、周りの文字に合います。 */
export const Props: StoryObj<Pick<IconProps, 'color' | 'label' | 'size' | 'strokeWidth'>> = {
  args: { size: 32, color: 'var(--soroe-accent)', strokeWidth: 1.3, label: 'Favorite' },
  argTypes: {
    size: { control: { type: 'range', min: 12, max: 96 } },
    color: { control: 'color' },
    strokeWidth: { control: { type: 'range', min: 0.8, max: 2.4, step: 0.1 } },
    label: { control: 'text' },
  },
  render: (args) => <HeartIcon {...args} />,
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('img', { name: 'Favorite' })).toBeVisible();
  }),
};
/** まとめて変えるときは CSS で。色は `color`、線は `--soroe-icon-stroke` を、囲む要素に付けます。 */
export const InATheme: StoryObj = {
  render: () => (
    <div className={s['row']}>
      {[lines['is-thin'], lines['is-normal'], lines['is-thick']].map((line) => (
        <span key={line} className={[lines['theme'], line].join(' ')}>
          <BellIcon /> <SettingsIcon /> <HeartIcon />
        </span>
      ))}
    </div>
  ),
};
