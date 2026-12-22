/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';

import { Button, ButtonLink, IconButton, type ButtonProps } from '../index';

/**
 * 操作のボタンです。ラベルは「何が起きるか」を動詞で書きます。
 *
 * - フォームを送るボタンには `type="submit"` を付ける（何も書かなければ `button`）
 * - ダイアログを開け閉めするときは、`onClick` ではなく `opens` / `closes` にダイアログの `id` を渡す
 * - 行や表の中など狭い所では `IconButton`。外へのリンクは `ButtonLink`
 */
const meta: Meta<ButtonProps> = {
  title: '部品/Button',
  component: Button,
  args: { children: 'Save', disabled: false, onClick: fn() },
};
export default meta;

export const Default: StoryObj<ButtonProps> = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};
export const Disabled: StoryObj<ButtonProps> = { args: { disabled: true } };
export const IconOnly: StoryObj<ButtonProps> = {
  render: ({ onClick }) => <IconButton icon="reset" label="Reset all controls" onClick={onClick} />,
};
export const Link: StoryObj<ButtonProps> = {
  render: () => <ButtonLink href="https://aozame-io.github.io/soroe/">Documentation</ButtonLink>,
};
