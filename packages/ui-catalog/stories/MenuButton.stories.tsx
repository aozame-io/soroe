/** @jsxImportSource #jsx */
import { CopyIcon, EllipsisIcon, PencilIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, waitFor } from '@soroe/soroe/test';
import { Menu, MenuItem, MenuSeparator, type MenuProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

import s from './layout.module.css';

type Args = MenuProps & { onDuplicate: () => void };

/**
 * A button that opens a list of actions. It does the opening, the closing and the keys by itself.
 *
 * - Choosing an item closes it. With `checked` items it stays open, to choose more
 * - Arrow keys, Home, End and first letters move. Escape or a click outside closes
 * - With only an icon, still write the name in `label`
 */
const meta: Meta<Args> = {
  title: 'Components/MenuButton',
  component: Menu,
  subcomponents: { MenuItem, MenuSeparator },
  args: { label: 'Actions', align: 'start', onDuplicate: fn() },
  argTypes: { children: { control: false }, icon: { control: false } },
  render: ({ onDuplicate, ...args }) => (
    <div className={s['menu']}>
      <Menu {...args}>
        <MenuItem title="Duplicate" icon={<CopyIcon />} onClick={onDuplicate} />
        <MenuItem title="Rename" icon={<PencilIcon />} onClick={onDuplicate} />
        <MenuSeparator />
        <MenuItem title="Show details" checked onClick={onDuplicate} />
      </Menu>
    </div>
  ),
};
export default meta;

export const Default: StoryObj<Args> = {
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByText('Actions'));
    const item = canvas.getByRole('menuitem', { name: 'Duplicate' });
    await waitFor(() => expect(item).toBeVisible());
    await userEvent.click(item);
    await expect(args.onDuplicate).toHaveBeenCalledOnce();
    await waitFor(() => expect(item).not.toBeVisible());
    await expect(canvas.getByText('Actions')).toHaveFocus();
  }),
};
export const Keyboard: StoryObj<Args> = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    canvas.getByText('Actions').focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(canvas.getByRole('menuitem', { name: 'Duplicate' })).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    await expect(canvas.getByRole('menuitemcheckbox', { name: 'Show details' })).toHaveFocus();
    await userEvent.keyboard('{Home}{ArrowDown}');
    await expect(canvas.getByRole('menuitem', { name: 'Rename' })).toHaveFocus();
    await userEvent.keyboard('s');
    await expect(canvas.getByRole('menuitemcheckbox', { name: 'Show details' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect(canvas.getByRole('menuitem', { name: 'Rename' })).not.toBeVisible();
    await expect(canvas.getByText('Actions')).toHaveFocus();
  }),
};
export const IconOnly: StoryObj<Args> = { args: { icon: <EllipsisIcon /> } };
