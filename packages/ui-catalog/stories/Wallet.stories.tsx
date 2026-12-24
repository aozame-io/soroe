/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';

import { Wallet } from './cards/wallet';
import { inEnglish } from './language';

/**
 * Cards in a pocket: press one, and it comes out to be turned in the hand. Made with `PaymentCard`,
 * `MemberCard` and `Ticket`: `still` in the pocket, `appears` outside of it.
 */
const meta: Meta = { title: 'Examples/Card wallet', component: Wallet };
export default meta;

export const Default: StoryObj = {};
export const TakenOut: StoryObj = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Harbor Climbing' }));
    await expect(canvas.getByRole('group', { name: 'Harbor Climbing' })).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Back to the wallet' })).toHaveFocus();
  }),
};
