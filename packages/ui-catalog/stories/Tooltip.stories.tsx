/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { Button, Tooltip, type TooltipProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * 操作するものに、言葉を少し足します。ポインターを乗せるか、キーボードで行くと出ます。
 *
 * - 無くても使えることだけを書く。タッチの画面では出ないことがある
 * - 出た言葉の上へポインターを動かしても消えない。Escape で消える
 * - アイコンだけのボタンの名前は `IconButton` の `label` がそのまま出すので、これは要らない
 */
const meta: Meta<TooltipProps> = {
  title: '部品/Tooltip',
  component: Tooltip,
  args: {
    text: 'Everyone in the team sees it.',
    children: (control) => <Button {...control}>Share</Button>,
  },
  argTypes: { children: { control: false } },
};
export default meta;

export const Default: StoryObj<TooltipProps> = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Share' });
    const tip = canvas.getByText('Everyone in the team sees it.');
    await expect(button).toHaveAccessibleDescription('Everyone in the team sees it.');
    await expect(tip).not.toBeVisible();
    await userEvent.hover(button);
    await waitFor(() => expect(tip).toBeVisible());
    await userEvent.hover(tip);
    await expect(tip).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect(tip).not.toBeVisible();
  }),
};
/** 出たままの見本。色やはみ出しを、自動の検査でも見る。 */
export const Open: StoryObj<TooltipProps> = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.tab();
    await expect(canvas.getByText('Everyone in the team sees it.')).toBeVisible();
  }),
};
export const WithKeyboard: StoryObj<TooltipProps> = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.tab();
    const tip = canvas.getByText('Everyone in the team sees it.');
    await expect(tip).toBeVisible();
    await userEvent.click(canvas.getByRole('button'));
    await expect(tip).not.toBeVisible();
  }),
};
