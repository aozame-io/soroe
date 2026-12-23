/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';
import {
  MenuBody,
  MenuCheckbox,
  MenuField,
  MenuItem,
  MenuSeparator,
  Select,
} from '@soroe/ui/preact';

import { inEnglish } from './language';

import s from './layout.module.css';

type Args = { onClick: () => void };

/**
 * A list of actions that a button opens.
 *
 * - Whoever opens it owns the position, and opening and closing (`hidden`, a click outside, Escape)
 * - Items that are on or off get `checked`
 * - To choose several, use `MenuCheckbox`; for fields such as `<select>`, `MenuField`. Give
 *   `MenuBody` `role="group"` and an `aria-label`
 */
const meta: Meta<Args> = {
  title: 'Components/Menu',
  subcomponents: { MenuBody, MenuCheckbox, MenuField, MenuItem, MenuSeparator },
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
/** With fields. It stays open after a choice, so several can be changed in a row. */
export const Fields: StoryObj<Args> = {
  render: ({ onClick }) => (
    <div className={s['menu']}>
      <MenuBody role="group" aria-label="View">
        <MenuCheckbox title="Grid" checked onChange={onClick} />
        <MenuCheckbox title="Outline" checked={false} onChange={onClick} />
        <MenuSeparator />
        <MenuField label="Zoom">
          <Select defaultValue="100">
            <option value="100">100%</option>
            <option value="200">200%</option>
          </Select>
        </MenuField>
      </MenuBody>
    </div>
  ),
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('checkbox', { name: 'Grid' })).toBeChecked();
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Outline' }));
    await expect(args.onClick).toHaveBeenCalledOnce();
    await expect(canvas.getByRole('combobox', { name: 'Zoom' })).toBeVisible();
  }),
};
