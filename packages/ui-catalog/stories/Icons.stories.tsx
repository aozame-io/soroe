/** @jsxImportSource #jsx */
import { BellIcon, CopyIcon, HeartIcon, SettingsIcon, type IconProps } from '@soroe/icons';
import { BellSolidIcon, HeartSolidIcon, SettingsSolidIcon } from '@soroe/icons/solid';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, spyOn } from '@soroe/soroe/test';
import { Button, IconButton, NavList } from '@soroe/ui/preact';

import { IconList } from './iconList';
import { inEnglish } from './language';

import lines from './iconList.module.css';
import s from './layout.module.css';

/**
 * All icons of `@soroe/icons`. Search for an English word, and press an icon to copy its import.
 *
 * - Each icon is a component, so an app gets only those it imports
 * - Size and color follow the text around it. Set `size` or the CSS `color` only to change that
 * - Screen readers skip it. Give it a `label` when the icon alone has a meaning
 */
const meta: Meta = {
  title: 'Icons',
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
/**
 * Pass the element itself to a component. Icons of any other set fit too: the component decides the
 * size and the color.
 */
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

/**
 * Size, color, stroke width, fill (`tone`) and accessible name are props of each icon. Without them it follows the
 * text around it.
 */
export const Props: StoryObj<Pick<IconProps, 'color' | 'label' | 'size' | 'strokeWidth' | 'tone'>> =
  {
    args: { size: 32, color: 'var(--soroe-accent)', strokeWidth: 1.3, tone: 0, label: 'Favorite' },
    argTypes: {
      size: { control: { type: 'range', min: 12, max: 96 } },
      color: { control: 'color' },
      strokeWidth: { control: { type: 'range', min: 0.8, max: 2.4, step: 0.1 } },
      tone: { control: { type: 'range', min: 0, max: 1, step: 0.1 } },
      label: { control: 'text' },
    },
    render: (args) => <HeartIcon {...args} />,
    play: inEnglish(async ({ canvas }) => {
      await expect(canvas.getByRole('img', { name: 'Favorite' })).toBeVisible();
    }),
  };
/**
 * To change many at once, use CSS on an element around them: `color` for the color,
 * `--soroe-icon-stroke` for the lines.
 */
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
/**
 * The same icons in four styles. Two-tone and sharp are CSS on an element around the icons:
 * `--soroe-icon-tone: 0.2`, and `--soroe-icon-cap: square` with `--soroe-icon-join: miter`. Solid icons
 * are drawn again to be filled, so they are another import: `HeartSolidIcon`, or `HeartIcon` from
 * `@soroe/icons/react/solid`.
 */
export const Styles: StoryObj = {
  render: () => (
    <div className={s['row']}>
      <span className={lines['theme']}>
        <BellIcon /> <SettingsIcon /> <HeartIcon />
      </span>
      <span className={lines['theme']}>
        <BellSolidIcon /> <SettingsSolidIcon /> <HeartSolidIcon />
      </span>
      <span className={[lines['theme'], lines['is-duotone']].join(' ')}>
        <BellIcon /> <SettingsIcon /> <HeartIcon />
      </span>
      <span className={[lines['theme'], lines['is-sharp']].join(' ')}>
        <BellIcon /> <SettingsIcon /> <HeartIcon />
      </span>
    </div>
  ),
};
