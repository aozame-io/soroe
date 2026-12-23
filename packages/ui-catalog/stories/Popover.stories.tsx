/** @jsxImportSource #jsx */
import { SettingsIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { FormField, Popover, TextField, type PopoverProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * A small surface beside a button, for a few settings or an explanation.
 *
 * - The rest of the page still works while it is open. A click outside or Escape closes it, and the
 *   focus goes back to the button
 * - Without room it opens on the other side, and it stays with the button on scrolling
 * - For a list of actions use `Menu`. If an answer is needed to go on, use `Dialog`
 */
const meta: Meta<PopoverProps> = {
  title: 'Components/Popover',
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
/** Shown open. The automatic checks look at its colors and its edges too. */
export const Open: StoryObj<PopoverProps> = {
  args: { icon: <SettingsIcon />, label: 'Size' },
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Size' }));
    await expect(await canvas.findByRole('textbox', { name: 'Width' })).toBeVisible();
  }),
};
