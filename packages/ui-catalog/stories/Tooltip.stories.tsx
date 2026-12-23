/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { Button, Tooltip, type TooltipProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * A few more words for something that can be used. They show on hover or keyboard focus.
 *
 * - Write only what people can do without: on touch screens it may never show
 * - It stays while the pointer moves onto the words. Escape hides it
 * - An icon button does not need it: `IconButton` shows its `label` this way already
 */
const meta: Meta<TooltipProps> = {
  title: 'Components/Tooltip',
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
/** Shown open. The automatic checks look at its colors and its edges too. */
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
