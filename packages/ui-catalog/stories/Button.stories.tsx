/** @jsxImportSource #jsx */
import { ResetIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';
import { Button, ButtonLink, IconButton, type ButtonProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * 操作のボタンです。ラベルは「何が起きるか」を動詞で書きます。
 *
 * - `tone="primary"` は、その画面でいちばんしてほしい操作に 1 つだけ。取り消せない操作は `danger`
 * - 並べて置くバーや、行の中では `quiet`（指すまで枠を出さない）。狭い行では `size="s"` も
 * - フォームを送るボタンには `type="submit"` を付ける（何も書かなければ `button`）
 * - ダイアログを開け閉めするときは、`onClick` ではなく `opens` / `closes` にダイアログの `id` を渡す
 * - 押したあとに待つ間は `busy`。フォーカスはそのままで、もう一度押しても何も起きない
 * - 行や表の中など狭い所では `IconButton`。外へのリンクは `ButtonLink`
 */
const meta: Meta<ButtonProps> = {
  title: '部品/Button',
  component: Button,
  args: {
    children: 'Save',
    tone: 'neutral',
    quiet: false,
    size: 'm',
    disabled: false,
    busy: false,
    onClick: fn(),
  },
  argTypes: {
    tone: { options: ['neutral', 'primary', 'danger'], control: 'inline-radio' },
    size: { options: ['s', 'm'], control: 'inline-radio' },
  },
};
export default meta;

export const Default: StoryObj<ButtonProps> = {
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(args.onClick).toHaveBeenCalledOnce();
  }),
};
export const Primary: StoryObj<ButtonProps> = { args: { tone: 'primary' } };
export const Danger: StoryObj<ButtonProps> = { args: { tone: 'danger', children: 'Delete' } };
export const Quiet: StoryObj<ButtonProps> = { args: { quiet: true, children: 'Run tests' } };
export const Small: StoryObj<ButtonProps> = { args: { size: 's', children: 'Exclude' } };
export const Disabled: StoryObj<ButtonProps> = { args: { disabled: true } };
export const Busy: StoryObj<ButtonProps> = {
  args: { busy: true, tone: 'primary' },
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    const button = canvas.getByRole('button', { name: 'Save' });
    await userEvent.click(button);
    await expect(args.onClick).not.toHaveBeenCalled();
    await expect(button).toHaveFocus();
  }),
};
export const IconOnly: StoryObj<ButtonProps> = {
  render: ({ onClick }) => (
    <IconButton icon={<ResetIcon />} label="Reset all controls" onClick={onClick} />
  ),
};
export const Link: StoryObj<ButtonProps> = {
  render: () => <ButtonLink href="https://aozame-io.github.io/soroe/">Documentation</ButtonLink>,
};
