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
 * ボタンから開く操作の一覧です。
 *
 * - 位置と開け閉め（`hidden`・外側のクリック・Escape）は、開く側が持つ
 * - 入・切のある項目には `checked` を渡す
 * - いくつも選ぶ項目は `MenuCheckbox`、`<select>` などの欄は `MenuField`。`MenuBody` には `role="group"` と `aria-label` を付ける
 */
const meta: Meta<Args> = {
  title: '部品/Menu',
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
/** 欄を並べるとき。選んでも閉じないので、いくつも続けて変えられる。 */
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
