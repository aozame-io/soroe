import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';

import { button, buttonLink, iconButton } from '../src';
import { row } from './row';

type Args = { label: string; disabled: boolean; onClick: (event: Event) => void };

/**
 * ラベルつきのボタンは、パネル・ダイアログ・空の表示での操作に使います。
 *
 * - ラベルは「何が起きるか」を動詞で書く（`Update story`）。アイコンは意味を足すときだけ
 * - 行や表の中など狭い所では `iconButton`。`label` は必ず渡す（読み上げとツールチップになる）
 * - 外へのリンクは `buttonLink`。ボタンに `location.href` を書かない
 */
const meta: Meta<Args> = {
  title: '部品/Button',
  args: { label: 'Update story', disabled: false, onClick: fn() },
  render: ({ label, disabled, onClick }) => button({ label, disabled, onClick }),
};
export default meta;

export const Default: StoryObj<Args> = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Update story' }));
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};
export const WithIcon: StoryObj<Args> = {
  render: ({ onClick }) =>
    row(
      button({ label: 'Update story', icon: 'check', onClick }),
      button({ label: 'Reset', icon: 'reset', onClick }),
    ),
};
export const Disabled: StoryObj<Args> = { args: { disabled: true } };
export const IconOnly: StoryObj<Args> = {
  render: ({ onClick }) =>
    row(
      iconButton({ icon: 'reset', label: 'Reset all controls', onClick }),
      iconButton({ icon: 'reset', label: 'Reset label', onClick, disabled: true }),
    ),
};
export const Link: StoryObj<Args> = {
  render: () =>
    buttonLink({
      label: 'Documentation',
      icon: 'docs',
      href: 'https://aozame-io.github.io/soroe/',
    }),
};
