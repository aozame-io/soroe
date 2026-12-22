/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';

import { MenuBody, MenuItem, MenuSeparator } from '../index';

import s from '../../stories/layout.module.css';

type Args = { onClick: () => void };

/**
 * ボタンから開く操作の一覧です。
 *
 * - 位置と開け閉め（`hidden`・外側のクリック・Escape）は、開く側が持つ
 * - 入・切のある項目には `checked` を渡す
 * - チェックボックスを並べるときは、`MenuBody` に `role="group"` と `aria-label` を付ける
 */
const meta: Meta<Args> = {
  title: '部品/Menu',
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
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('menuitemcheckbox', { name: /Show sidebar/u })).toBeChecked();
    await userEvent.click(canvas.getByRole('menuitem', { name: /Keyboard/u }));
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};
