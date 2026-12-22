import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, screen, waitFor } from '@soroe/soroe/test';

import { button, dialog, dialogActions, openDialog, textField } from '../src';

function open(from: Element): void {
  const el = dialog(
    {
      title: 'Create new story',
      description: 'This will add a new story to your existing stories file.',
    },
    textField({ 'aria-label': 'Story export name', placeholder: 'Story export name' }),
    dialogActions(
      button({ label: 'Cancel', onClick: () => el.close() }),
      button({ label: 'Create', onClick: () => el.close() }),
    ),
  );
  // A dialog is added to <body>, outside the story's theme
  const theme = from.closest<HTMLElement>('[data-soroe-theme]')?.dataset['soroeTheme'];
  if (theme !== undefined) el.dataset['soroeTheme'] = theme;
  openDialog(el);
}

/**
 * 続ける前に答えが要るときだけ使います。結果を知らせるだけなら出しません。
 *
 * - 題は動詞で、これからすることを書く
 * - ボタンは右寄せで、進むほうを最後に置く
 * - Escape で閉じる。閉じるとページから消える
 */
const meta: Meta = { title: '部品/Dialog' };
export default meta;

export const Default: StoryObj = {
  render: () => {
    const opener = button({ label: 'Create new story', onClick: () => open(opener) });
    return opener;
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Create new story' }));
    const shown = await screen.findByRole('dialog', { name: 'Create new story' });
    await expect(shown).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(shown).not.toBeInTheDocument());
  },
};
