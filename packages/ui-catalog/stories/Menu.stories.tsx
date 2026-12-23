/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';
import { MenuBody, MenuItem, MenuSeparator } from '@soroe/ui/preact';

import { inEnglish } from './language';

import s from './layout.module.css';

type Args = { onClick: () => void };

/**
 * A list of actions that a button opens.
 *
 * - Whoever opens it owns the position, and opening and closing (`hidden`, a click outside, Escape)
 * - Items that are on or off get `checked`. The menu stays open, so several can be changed in a row
 */
const meta: Meta<Args> = {
  title: 'Components/Menu',
  subcomponents: { MenuBody, MenuItem, MenuSeparator },
  args: { onClick: fn() },
  render: ({ onClick }) => (
    <div className={s['menu']}>
      <MenuBody>
        <MenuItem title="Keyboard shortcuts" keys="⌘ ⇧ ," onClick={onClick} />
        <MenuSeparator />
        <MenuItem title="Show sidebar" checked keys="⌥ S" onClick={onClick} />
        <MenuItem title="Show toolbar" checked={false} keys="⌥ T" onClick={onClick} />
      </MenuBody>
    </div>
  ),
};
export default meta;

export const Default: StoryObj<Args> = {
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('menuitemcheckbox', { name: /Show sidebar/u })).toBeChecked();
    await userEvent.click(canvas.getByRole('menuitem', { name: /Keyboard/u }));
    await expect(args.onClick).toHaveBeenCalledOnce();
  }),
};
