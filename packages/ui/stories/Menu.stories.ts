import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';

import { h, menuBody, menuItem, menuSeparator } from '../src';

import s from './layout.module.css';

type Args = { onClick: () => void };

/**
 * ボタンから開く操作の一覧。
 *
 * - 位置と開け閉め（`hidden`・外側のクリック・Escape）は開く側が持つ
 * - 入・切のある項目は `checked` を渡す。渡さない項目には印の分の余白だけが入り、文字がそろう
 * - 数個なら区切らない。役割の違うまとまりができたら `menuSeparator`
 */
const meta: Meta<Args> = {
  title: '部品/Menu',
  args: { onClick: fn() },
  render: ({ onClick }) =>
    h(
      'div',
      { class: s['menu'] },
      menuBody(
        {},
        menuItem({ title: 'About', onClick }),
        menuItem({ title: 'Keyboard shortcuts', onClick, keys: '⌘ ⇧ ,' }),
        menuSeparator(),
        menuItem({ title: 'Show sidebar', onClick, checked: true, keys: '⌥ S' }),
        menuItem({ title: 'Show toolbar', onClick, checked: false, keys: '⌥ T' }),
      ),
    ),
};
export default meta;

export const Default: StoryObj<Args> = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('menuitemcheckbox', { name: /Show sidebar/u })).toBeChecked();
    await userEvent.click(canvas.getByRole('menuitem', { name: 'About' }));
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};
