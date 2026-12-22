/** @jsxImportSource #jsx */
import { SettingsIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { FormField, Popover, TextField, type PopoverProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * ボタンの横に出る、小さい面です。少しの設定や、言葉の説明を入れます。
 *
 * - 開いていても、ページのほかの場所は使える。外を押すか Escape で閉じて、フォーカスはボタンに戻る
 * - 場所が無ければ反対側に出て、スクロールしてもボタンに付いていく
 * - 操作を並べるなら `Menu`、答えるまで進めないなら `Dialog`
 */
const meta: Meta<PopoverProps> = {
  title: '部品/Popover',
  component: Popover,
  args: {
    label: 'Size…',
    title: 'Size',
    children: (
      <FormField label="Width">
        {(control) => <TextField {...control} defaultValue="320" />}
      </FormField>
    ),
  },
  argTypes: {
    align: { options: ['start', 'center', 'end'], control: 'inline-radio' },
    children: { control: false },
  },
};
export default meta;

export const Default: StoryObj<PopoverProps> = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Size…' });
    await userEvent.click(button);
    const panel = await canvas.findByRole('dialog', { name: 'Size' });
    await waitFor(() => {
      const gap = panel.getBoundingClientRect().top - button.getBoundingClientRect().bottom;
      return expect(gap).toBeCloseTo(6, 0);
    });
    await userEvent.click(button);
    await expect(panel).not.toBeVisible();
  }),
};
/** 開いたままの見本。色やはみ出しを、自動の検査でも見る。 */
export const Open: StoryObj<PopoverProps> = {
  args: { icon: <SettingsIcon />, label: 'Size' },
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Size' }));
    await expect(await canvas.findByRole('textbox', { name: 'Width' })).toBeVisible();
  }),
};
