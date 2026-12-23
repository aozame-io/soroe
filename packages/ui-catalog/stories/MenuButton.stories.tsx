/** @jsxImportSource #jsx */
import { CopyIcon, EllipsisIcon, PencilIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, waitFor } from '@soroe/soroe/test';
import { Card, ContextMenu, Menu, MenuItem, MenuSeparator, type MenuProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

import s from './layout.module.css';

type Args = MenuProps & { onDuplicate: () => void };

/**
 * A button that opens a list of actions. It does the opening, the closing and the keys by itself.
 *
 * - Choosing an item closes it. With `checked` items it stays open, to choose more
 * - Arrow keys, Home, End and first letters move. Escape or a click outside closes
 * - With only an icon, still write the name in `label`
 * - `ContextMenu` opens the same list where the context menu is asked for, such as with a right click
 */
const meta: Meta<Args> = {
  title: 'Components/MenuButton',
  component: Menu,
  subcomponents: { MenuItem, MenuSeparator, ContextMenu },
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

/**
 * The same actions on a right click, a long press, Shift+F10 or the menu key. Not everybody looks
 * for them there: keep a `Menu` in sight too.
 */
export const RightClick: StoryObj<Args> = {
  render: ({ onDuplicate }) => (
    <div className={s['menu']}>
      <ContextMenu
        label="Actions for the file"
        menu={
          <>
            <MenuItem title="Duplicate" icon={<CopyIcon />} onClick={onDuplicate} />
            <MenuItem title="Rename" icon={<PencilIcon />} onClick={onDuplicate} />
          </>
        }
      >
        <Card title="report.pdf">Right-click this card.</Card>
      </ContextMenu>
    </div>
  ),
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    const card = canvas.getByText('Right-click this card.');
    const item = canvas.getByRole('menuitem', { name: 'Duplicate', hidden: true });
    await expect(item).not.toBeVisible();
    const at = card.getBoundingClientRect();
    card.dispatchEvent(
      new MouseEvent('contextmenu', {
        bubbles: true,
        cancelable: true,
        button: 2,
        clientX: at.left + 40,
        clientY: at.top + 4,
      }),
    );
    await waitFor(() => expect(item).toHaveFocus());
    await userEvent.keyboard('{ArrowDown}');
    await expect(canvas.getByRole('menuitem', { name: 'Rename' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(args.onDuplicate).toHaveBeenCalledOnce();
    await waitFor(() => expect(item).not.toBeVisible());
  }),
};
