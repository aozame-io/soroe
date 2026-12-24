/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { PaymentCard, type PaymentCardProps } from '@soroe/ui/preact';

import { PayForm } from './cards/payForm';
import { inEnglish } from './language';

/**
 * A credit or debit card: the one that is kept, or the one that is being typed.
 *
 * - It only shows. It keeps no number and sends none
 * - For a card that is kept, give `last4`: an app should not know more of it
 * - `side` turns it over from outside, as while the security code is typed
 * - The signs of Visa and the others belong to them. Put the one you may use in `logo`
 */
const meta: Meta<PaymentCardProps> = {
  title: 'Components/PaymentCard',
  component: PaymentCard,
  args: {
    issuer: 'Northlight Bank',
    logo: 'Debit',
    last4: '4242',
    holder: 'Mika Sato',
    expires: '09/29',
    contactless: true,
    children: 'Lost it? Call the number in the app at any time.',
  },
};
export default meta;
type Story = StoryObj<PaymentCardProps>;

export const Default: Story = {};
export const Metal: Story = { args: { finish: 'metal', color: '#23262e' } };
/** The card fills in as one types, and turns over for the code on its back. */
export const WhileTyping: Story = {
  render: () => <PayForm />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Card number'), '4000056655');
    await expect(canvas.getByLabelText('Card number')).toHaveValue('4000 0566 55');
    await expect(canvas.getByText('55••')).toBeInTheDocument();
    await userEvent.click(canvas.getByLabelText('Security code'));
    await expect(canvas.getByRole('button', { name: 'Show the front' })).toBeVisible();
    await userEvent.click(canvas.getByLabelText('Name on the card'));
    await expect(canvas.getByRole('button', { name: 'Show the back' })).toBeVisible();
  }),
};
