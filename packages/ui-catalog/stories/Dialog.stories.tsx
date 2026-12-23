/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { Button, Dialog, DialogActions, type DialogProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * 続ける前に答えが要るときだけ使います。
 *
 * - 開くのは `<Button opens="id">`、閉じるのは `<Button closes="id">` か Escape。JavaScript が無くても動く
 * - 題は動詞で、これからすることを書く。ボタンは `DialogActions` に入れ、進むほうを最後に置く
 */
const meta: Meta<DialogProps> = {
  title: '部品/Dialog',
  component: Dialog,
  subcomponents: { DialogActions },
  args: {
    id: 'delete',
    title: 'Delete the file?',
    description: 'You cannot get it back.',
    wide: false,
  },
  render: (args) => (
    <>
      <Button opens={args.id}>Delete…</Button>
      <Dialog {...args}>
        <DialogActions>
          <Button closes={args.id}>Cancel</Button>
          <Button closes={args.id}>Delete</Button>
        </DialogActions>
      </Dialog>
    </>
  ),
};
export default meta;

export const Default: StoryObj<DialogProps> = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete…' }));
    const shown = await canvas.findByRole('dialog', { name: 'Delete the file?' });
    await expect(shown).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(shown).not.toBeVisible());
  }),
};
export const Wide: StoryObj<DialogProps> = { args: { id: 'delete-wide', wide: true } };
