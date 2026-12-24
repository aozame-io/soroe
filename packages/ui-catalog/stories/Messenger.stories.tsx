/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor, within } from '@soroe/soroe/test';

import { inEnglish } from './language';
import { Messenger } from './messenger/Messenger';

/**
 * The screen of a messaging app, to copy: the list of conversations beside the one that is open. On
 * a phone it is one of the two. The answers come from a timer, and nothing leaves the page.
 */
const meta: Meta = { title: 'Examples/Messaging app', component: Messenger };
export default meta;

export const Default: StoryObj = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    const field = canvas.getByRole('textbox', { name: 'Message' });
    // Writing @ opens the people; Enter takes the name and sends nothing yet
    await userEvent.type(field, '@chl');
    await expect(await canvas.findByRole('option', { name: /Chloé Martin/u })).toBeVisible();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(field).toHaveValue('@Chloé Martin '));
    await userEvent.type(field, 'can you?{Enter}');
    const messages = within(canvas.getByRole('group', { name: 'Messages' }));
    await expect(await messages.findByText('Sent')).toBeInTheDocument();
    await expect(await messages.findByText('Read', {}, { timeout: 4000 })).toBeVisible();
    await expect(await messages.findByText('Sounds good!', {}, { timeout: 4000 })).toBeVisible();
  }),
};
