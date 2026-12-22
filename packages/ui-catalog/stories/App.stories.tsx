/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';

import { inEnglish } from './language';
import { TaskApp } from './taskApp';

/** 部品だけで組んだ小さい Web アプリです。画面のための CSS は 1 行も書いていません。 */
const meta: Meta = { title: '見本/小さいアプリ', component: TaskApp };
export default meta;

export const Default: StoryObj = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Add' }));
    const title = canvas.getByRole('textbox', { name: /^Title/u });
    await expect(title).toBeInvalid();
    await expect(title).toHaveFocus();
    await expect(title).toHaveAccessibleDescription('Write what to do.');
    await userEvent.type(title, 'Water the plants');
    await userEvent.click(canvas.getByRole('button', { name: 'Add' }));
    await expect(await canvas.findByRole('rowheader', { name: 'Water the plants' })).toBeVisible();
    await expect(canvas.getByRole('status')).toHaveTextContent('Added.');
  }),
};
export const Empty: StoryObj = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText('Done'));
    await userEvent.click(canvas.getByRole('button', { name: 'Delete done tasks…' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Delete' }));
    await expect(await canvas.findByText(/Nothing here/u)).toBeVisible();
  }),
};
