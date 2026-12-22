import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';
import { button, icon } from '@soroe/ui';

import { row } from './row';

type Args = { label: string; disabled: boolean; onClick: (event: Event) => void };

/**
 * ラベルつきのボタンは、パネル・ダイアログ・空の表示での操作に使います。
 *
 * - ラベルは「何が起きるか」を動詞で書く（`Update story`）。アイコンは意味を足すときだけ
 */
const meta: Meta<Args> = {
  title: '部品/Button',
  args: { label: 'Update story', disabled: false, onClick: fn() },
  render: ({ label, disabled, onClick }) => button({ disabled, onClick }, label),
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
      button({ onClick }, icon('check'), 'Update story'),
      button({ onClick }, icon('reset'), 'Reset'),
    ),
};
export const Disabled: StoryObj<Args> = { args: { disabled: true } };
