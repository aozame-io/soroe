/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { Button, Dialog, DialogActions, type DialogProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * Only for when an answer is needed before going on.
 *
 * - `<Button opens="id">` opens it; `<Button closes="id">` or Escape closes it, even without
 *   JavaScript
 * - The title is a verb: what is about to happen. Put the buttons in `DialogActions`, the one that
 *   goes on last
 */
const meta: Meta<DialogProps> = {
  title: 'Components/Dialog',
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
